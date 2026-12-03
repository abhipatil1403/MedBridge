#!/usr/bin/env python3
"""
MedBridge 2.0 - Medigence India Directory Web Scraper (scraper.py)
-----------------------------------------------------------------
A modular, async Python web scraper using Playwright, BeautifulSoup4, and pandas.
Extracts publicly available hospital, doctor, and treatment cost data for India
from https://medigence.com/ while adhering to PRD compliance, deduplication, and
robots.txt exclusions.
"""

import argparse
import asyncio
import logging
import os
import random
import re
import sys
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple

import pandas as pd
from bs4 import BeautifulSoup
from playwright.async_api import Browser, BrowserContext, Page, async_playwright

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("MedigenceScraper")

# ---------------------------------------------------------------------------
# Compliance & robots.txt Rules
# ---------------------------------------------------------------------------
# Prohibited superlative terms regex (PRD COMPLY-1 / PROFILE-11)
SUPERLATIVE_REGEX = re.compile(
    r"\b(best|no\.?\s*1|number\s*one|100%\s*(success|cure|guaranteed)|guaranteed\s*cure|miracle)\b",
    re.IGNORECASE,
)

# CRITICAL robots.txt Exclusions - NEVER request or intercept these paths
DISALLOWED_URL_PATTERNS = [
    re.compile(r"/speciality/", re.IGNORECASE),
    re.compile(r"/(?:hospital|doctor)/[^/]+/reviews", re.IGNORECASE),
    re.compile(
        r"/(?:load_cost_trends|load_estimate|result_list|hsrp_all|dsrp_all)/",
        re.IGNORECASE,
    ),
    re.compile(r"/(?:manage|administration)", re.IGNORECASE),
    re.compile(r"/authenticate/", re.IGNORECASE),
    re.compile(r"/book/", re.IGNORECASE),
]

# Base Directory URLs for India
HOSPITALS_URL_TEMPLATE = "https://medigence.com/clinics/all/all/india?page={page}"
DOCTORS_URL_TEMPLATE = "https://medigence.com/doctors/all/all/india?page={page}"


class ComplianceFilter:
    """Evaluates text fields for prohibited medical advertising terms."""

    @staticmethod
    def check_compliance(*fields) -> str:
        """
        Returns 'FLAGGED_SUPERLATIVE' if any text matches prohibited superlatives,
        otherwise returns 'CLEAN'.
        """
        for text in fields:
            if text and isinstance(text, str):
                if SUPERLATIVE_REGEX.search(text):
                    return "FLAGGED_SUPERLATIVE"
        return "CLEAN"


async def setup_route_interceptor(context: BrowserContext) -> None:
    """Enforce strict robots.txt compliance by blocking disallowed endpoints at the network level."""

    async def route_handler(route):
        req_url = route.request.url
        for pattern in DISALLOWED_URL_PATTERNS:
            if pattern.search(req_url):
                logger.warning(f"Blocked disallowed route per robots.txt: {req_url}")
                await route.abort()
                return
        await route.continue_()

    await context.route("**/*", route_handler)


# ---------------------------------------------------------------------------
# Dynamic DOM Expansion Helper
# ---------------------------------------------------------------------------
async def expand_all_cards(page: Page, max_clicks: int = 10) -> int:
    """
    Handles dynamic 'Load More Hospitals' / 'View More Doctors' button clicks.
    1. Waits for initial cards to render (networkidle).
    2. Locates visible 'Load More' or 'View More' buttons.
    3. Scrolls into view and clicks up to max_clicks.
    4. Waits random.uniform(2.0, 3.5) seconds for new cards to append to DOM.
    5. Stops early if card count does not increase after a click.
    """
    logger.info("Waiting for initial cards to render (networkidle)...")
    try:
        await page.wait_for_load_state("networkidle", timeout=30000)
    except Exception as e:
        logger.warning(f"Networkidle wait timed out or failed: {e}")

    card_selector = (
        ".csrp-hospital-card, .dsrp-doctor-card, "
        "div[class*='hospital-card'], div[class*='doctor-card']"
    )

    async def get_card_count() -> int:
        return await page.locator(card_selector).count()

    initial_count = await get_card_count()
    logger.info(f"Initial rendered cards count: {initial_count}")

    clicks = 0
    while clicks < max_clicks:
        # Prioritize primary pagination button (id="paginator" or text containing Load More / View More Doctors)
        target_btn = None

        paginator_loc = page.locator(
            "#paginator, "
            "button:has-text('Load More Hospitals'), a:has-text('Load More Hospitals'), "
            "button:has-text('View More Doctors'), a:has-text('View More Doctors'), "
            "button:has-text('Load More'), a:has-text('Load More')"
        )
        count = await paginator_loc.count()
        for i in range(count):
            candidate = paginator_loc.nth(i)
            if await candidate.is_visible():
                c_class = await candidate.get_attribute("class") or ""
                # Avoid bio-expansion buttons inside individual cards
                if "expand-content-btn" not in c_class:
                    target_btn = candidate
                    break

        # Fallback to general locator specified in PRD
        if not target_btn:
            fallback_loc = page.locator(
                "button:has-text('Load More'), a:has-text('Load More'), "
                "button:has-text('View More'), a:has-text('View More')"
            )
            fb_count = await fallback_loc.count()
            for i in range(fb_count):
                candidate = fallback_loc.nth(i)
                if await candidate.is_visible():
                    c_class = await candidate.get_attribute("class") or ""
                    c_text = (await candidate.inner_text()).strip().lower()
                    if "expand-content-btn" not in c_class and (
                        "more" in c_text or "paginator" in c_class
                    ):
                        target_btn = candidate
                        break

        if not target_btn or not await target_btn.is_visible():
            logger.info("No further visible 'Load More' / 'View More' button found.")
            break

        prev_count = await get_card_count()
        btn_text = (await target_btn.inner_text()).strip()
        logger.info(
            f"Clicking '{btn_text}' (Click {clicks + 1}/{max_clicks}). Current cards: {prev_count}..."
        )

        try:
            await target_btn.scroll_into_view_if_needed()
            await target_btn.click(timeout=10000)
        except Exception as e:
            logger.warning(f"Standard click failed: {e}. Attempting JS evaluate click...")
            try:
                await target_btn.evaluate("el => el.click()")
            except Exception as js_err:
                logger.error(f"JS click failed: {js_err}. Stopping expansion.")
                break

        clicks += 1
        wait_time = random.uniform(2.0, 3.5)
        logger.info(f"Sleeping {wait_time:.2f}s for DOM updates...")
        await asyncio.sleep(wait_time)

        # Allow network requests to finish if any
        try:
            await page.wait_for_load_state("networkidle", timeout=5000)
        except Exception:
            pass

        new_count = await get_card_count()
        logger.info(f"Card count after click: {new_count} (was {prev_count})")
        if new_count <= prev_count:
            logger.info("Total card count did not increase after click. Stopping early.")
            break

    total_cards = await get_card_count()
    logger.info(f"Expansion complete. Total cards: {total_cards} after {clicks} clicks.")
    return total_cards


# ---------------------------------------------------------------------------
# Data Parsers
# ---------------------------------------------------------------------------
class MedigenceDataParser:
    """Parses BeautifulSoup DOM elements into standardized dictionaries."""

    @staticmethod
    def parse_hospital_card(card, source_url: str, retrieved_at: str) -> Optional[Dict]:
        """Extracts hospital details from a single hospital card."""
        name_el = card.select_one(
            ".hospital-title-csrp span[itemprop='name'], "
            ".hospital-title-csrp, "
            "h2 a span, "
            "meta[itemprop='name']"
        )
        if name_el:
            hospital_name = (
                name_el.get("content")
                if name_el.name == "meta"
                else name_el.get_text(strip=True)
            )
        else:
            return None

        # Profile URL
        url_el = card.select_one(
            ".hospital-title-csrp, meta[itemprop='url'], a[href*='/hospital/']"
        )
        profile_url = ""
        if url_el:
            profile_url = url_el.get("content") or url_el.get("href", "")
            if profile_url.startswith("/"):
                profile_url = f"https://medigence.com{profile_url}"

        # Image URL
        img_el = card.select_one("img.hospital-img, img[itemprop='image']")
        image_url = img_el.get("src", "") if img_el else ""

        # City & Country
        city = ""
        country = "India"
        addr_meta = card.select_one("meta[itemprop='address']")
        if addr_meta and addr_meta.get("content"):
            parts = [p.strip() for p in addr_meta.get("content").split(",") if p.strip()]
            if len(parts) >= 2:
                city = parts[0]
                country = parts[-1]
            elif len(parts) == 1:
                city = parts[0]
        else:
            loc_p = card.select_one("p.text-secondary.small, p:has(i.fa-map-marker)")
            if loc_p:
                parts = [p.strip() for p in loc_p.get_text(strip=True).split(",") if p.strip()]
                if len(parts) >= 2:
                    city = parts[0]
                    country = parts[-1]
                elif len(parts) == 1:
                    city = parts[0]

        card_text = card.get_text(" ", strip=True)

        # Public rating & review count
        public_rating = ""
        public_review_count = ""
        star_span = card.select_one(".fa-star + span, i.text-warning + span")
        if star_span:
            public_rating = star_span.get_text(strip=True)
        else:
            m_rat = re.search(r"(\d+(?:\.\d+)?)\s*(?:stars?|/5|\s*-\s*\d+\s*reviews)", card_text)
            if m_rat:
                public_rating = m_rat.group(1)

        rev_m = re.search(r"(\d+)\s+reviews", card_text)
        if rev_m:
            public_review_count = rev_m.group(1)

        # Bed count
        bed_count = ""
        bed_m = re.search(r"(\d+\+?)\s+Beds", card_text, re.IGNORECASE)
        if bed_m:
            bed_count = bed_m.group(1)

        # Procedures count
        procedures_count = ""
        proc_m = re.search(r"(\d+\+?)\s+Procedures", card_text, re.IGNORECASE)
        if proc_m:
            procedures_count = proc_m.group(1)

        # Accreditations
        accred_elements = card.select(".bg-light-green, .badge")
        accred_list = []
        known_accreds = {"JCI", "NABH", "NABL", "ISO", "CAP"}
        for acc in accred_elements:
            txt = acc.get_text(strip=True)
            if any(k in txt.upper() for k in known_accreds):
                accred_list.append(txt)
        accreditations = ", ".join(dict.fromkeys(accred_list))

        compliance_flag = ComplianceFilter.check_compliance(
            hospital_name, city, country, accreditations, card_text
        )

        return {
            "hospital_name": hospital_name,
            "city": city,
            "country": country,
            "accreditations": accreditations,
            "bed_count": bed_count,
            "procedures_count": procedures_count,
            "public_rating": public_rating,
            "public_review_count": public_review_count,
            "image_url": image_url,
            "profile_url": profile_url,
            "source_url": source_url,
            "retrieved_at": retrieved_at,
            "source_tier": "Tier 2",
            "verification_status": "Unverified (scraped)",
            "compliance_flag": compliance_flag,
        }

    @staticmethod
    def parse_doctor_card(card, source_url: str, retrieved_at: str) -> Optional[Dict]:
        """Extracts doctor details from a single doctor card."""
        name_el = card.select_one(
            "h3 a span[itemprop='name'], h3 a, meta[itemprop='name'], h3 span"
        )
        if name_el:
            doctor_name = (
                name_el.get("content")
                if name_el.name == "meta"
                else name_el.get_text(strip=True)
            )
        else:
            return None

        # Profile URL
        url_el = card.select_one("h3 a, meta[itemprop='url'], a[href*='/doctor/']")
        profile_url = ""
        if url_el:
            profile_url = url_el.get("content") or url_el.get("href", "")
            if profile_url.startswith("/"):
                profile_url = f"https://medigence.com{profile_url}"

        # Image URL
        img_el = card.select_one("figure img, img[itemprop='image']")
        image_url = img_el.get("src", "") if img_el else ""

        # Hospital Affiliation
        hosp_el = card.select_one(
            "[itemprop='hospitalAffiliation'] [itemprop='name'], "
            "[itemprop='hospitalAffiliation'] a"
        )
        hospital_affiliation = hosp_el.get_text(strip=True) if hosp_el else ""

        # City & Country
        city = ""
        country = "India"
        addr_meta = card.select_one(
            "[itemprop='hospitalAffiliation'] meta[itemprop='address'], meta[itemprop='address']"
        )
        if addr_meta and addr_meta.get("content"):
            parts = [p.strip() for p in addr_meta.get("content").split(",") if p.strip()]
            if len(parts) >= 2:
                city = parts[0]
                country = parts[-1]
            elif len(parts) == 1:
                city = parts[0]
        else:
            aff_p = card.select_one("p[itemprop='hospitalAffiliation']")
            if aff_p:
                aff_text = aff_p.get_text(strip=True)
                if hospital_affiliation in aff_text:
                    aff_text = aff_text.replace(hospital_affiliation, "")
                parts = [p.strip() for p in aff_text.split(",") if p.strip()]
                for p in parts:
                    if p.lower() == "india":
                        country = "India"
                    elif p:
                        city = p

        # Specialty & Experience
        specialty = ""
        sub_specialty = ""
        years_of_experience = ""

        spec_p = card.select_one("p[itemprop='medicalSpecialty']")
        if spec_p:
            spec_text = spec_p.get_text(strip=True)
            parts = [p.strip() for p in spec_text.split("•") if p.strip()]
            if parts:
                specialty = parts[0]
            if len(parts) > 1:
                exp_m = re.search(r"(\d+)\s+years", parts[1], re.IGNORECASE)
                if exp_m:
                    years_of_experience = exp_m.group(1)

        if not specialty:
            brand_meta = card.select_one("[itemprop='brand'] meta[itemprop='name']")
            if brand_meta:
                specialty = brand_meta.get("content", "")

        # Bio Content
        bio_div = card.select_one(".doctor-content, div[id*='doctor-content']")
        bio_text = bio_div.get_text(" ", strip=True) if bio_div else ""

        if not years_of_experience and bio_text:
            exp_m = re.search(
                r"(\d+)\s+years\s+(?:of\s+)?(?:professional\s+)?experience",
                bio_text,
                re.IGNORECASE,
            )
            if exp_m:
                years_of_experience = exp_m.group(1)

        # Qualifications
        qualifications = ""
        if bio_text:
            m_qual = re.search(
                r"(?:Dr\.?\s*)?[A-Za-z\s]+?,\s*([^,]+(?:,\s*\d{4})?),\s*is\s+a",
                bio_text,
                re.IGNORECASE,
            )
            if m_qual:
                qualifications = m_qual.group(1).strip()
            else:
                m_deg = re.search(
                    r"\b(M\.?B\.?B\.?S\.?|M\.?D\.?|M\.?S\.?|D\.?N\.?B\.?|M\.?Ch\.?|D\.?M\.?|B\.?D\.?S\.?|M\.?D\.?S\.?|FRCS|MRCP)[^,.\n]*",
                    bio_text,
                )
                if m_deg:
                    qualifications = m_deg.group(0).strip()

        # Areas of expertise
        areas_of_expertise = ""
        if bio_text:
            m_exp = re.search(r"areas of expertise include\s+([^.]+)", bio_text, re.IGNORECASE)
            if m_exp:
                areas_of_expertise = m_exp.group(1).strip()

        # Languages Spoken
        lang_badges = card.select(".badge.rounded-pill.dsrp-featured-savings-badge, .badge")
        languages = []
        known_langs = {
            "english",
            "hindi",
            "bengali",
            "telugu",
            "marathi",
            "tamil",
            "urdu",
            "gujarati",
            "kannada",
            "malayalam",
            "punjabi",
            "oriya",
            "assamese",
            "french",
            "german",
            "spanish",
            "arabic",
            "russian",
        }
        for b in lang_badges:
            txt = b.get_text(strip=True)
            if txt.lower() in known_langs:
                languages.append(txt)
        languages_spoken = ", ".join(dict.fromkeys(languages))

        # Teleconsult fee (USD)
        teleconsult_fee_usd: Optional[float] = None
        price_meta = card.select_one("[itemprop='offers'] meta[itemprop='price']")
        if price_meta and price_meta.get("content"):
            try:
                teleconsult_fee_usd = float(price_meta.get("content").strip())
            except ValueError:
                pass

        if teleconsult_fee_usd is None:
            fee_el = card.select_one(
                ".dsrp-featured-price .currency-amount, .dsrp-featured-pricing .currency-amount"
            )
            if fee_el:
                try:
                    teleconsult_fee_usd = float(fee_el.get_text(strip=True))
                except ValueError:
                    pass

        if teleconsult_fee_usd is None and bio_text:
            m_fee = re.search(r"(?:USD|\$)\s*(\d+(?:\.\d+)?)", bio_text)
            if m_fee:
                try:
                    teleconsult_fee_usd = float(m_fee.group(1))
                except ValueError:
                    pass

        all_card_text = card.get_text(" ", strip=True)
        compliance_flag = ComplianceFilter.check_compliance(
            doctor_name,
            specialty,
            qualifications,
            hospital_affiliation,
            areas_of_expertise,
            all_card_text,
        )

        return {
            "doctor_name": doctor_name,
            "specialty": specialty,
            "sub_specialty": sub_specialty,
            "qualifications": qualifications,
            "years_of_experience": years_of_experience,
            "hospital_affiliation": hospital_affiliation,
            "city": city,
            "country": country,
            "languages_spoken": languages_spoken,
            "areas_of_expertise": areas_of_expertise,
            "teleconsult_fee_usd": teleconsult_fee_usd,
            "image_url": image_url,
            "profile_url": profile_url,
            "source_url": source_url,
            "retrieved_at": retrieved_at,
            "source_tier": "Tier 2",
            "verification_status": "Unverified (scraped)",
            "compliance_flag": compliance_flag,
        }

    @staticmethod
    def parse_treatment_costs_from_doctor(
        card, doc_dict: Dict, source_url: str, retrieved_at: str
    ) -> Optional[Dict]:
        """Extracts consultation cost range for a doctor into treatment_costs format."""
        fee = doc_dict.get("teleconsult_fee_usd")
        if fee is None:
            return None

        # Check for strikethrough original price to form range (e.g. min 35, max 40)
        orig_price_el = card.select_one(
            ".text-decoration-line-through .currency-amount"
        )
        max_fee = fee
        if orig_price_el:
            try:
                orig_val = float(orig_price_el.get_text(strip=True))
                if orig_val > fee:
                    max_fee = orig_val
            except ValueError:
                pass

        compliance_flag = ComplianceFilter.check_compliance(
            "Online Video Consultation",
            doc_dict.get("specialty", ""),
            doc_dict.get("doctor_name", ""),
            doc_dict.get("city", ""),
        )

        return {
            "treatment_name": "Online Video Consultation",
            "specialty": doc_dict.get("specialty", ""),
            "provider_name": doc_dict.get("doctor_name", ""),
            "city": doc_dict.get("city", ""),
            "min_cost_usd": fee,
            "max_cost_usd": max_fee,
            "is_estimate": True,
            "source_url": source_url,
            "retrieved_at": retrieved_at,
            "source_tier": "Tier 2",
            "verification_status": "Unverified (scraped)",
            "compliance_flag": compliance_flag,
        }

    @staticmethod
    def parse_treatment_costs_from_tables(
        soup: BeautifulSoup, source_url: str, retrieved_at: str
    ) -> List[Dict]:
        """Parses any consultation or procedure cost tables embedded on the directory page."""
        costs = []
        tables = soup.find_all("table")
        for table in tables:
            rows = table.select("tbody tr")
            for tr in rows:
                cols = tr.find_all(["td", "th"])
                if len(cols) >= 2:
                    name_text = cols[0].get_text(strip=True)
                    cost_text = cols[1].get_text(strip=True)

                    # Extract price numbers
                    cost_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:USD|\$)?", cost_text)
                    if cost_match and name_text:
                        val = float(cost_match.group(1))

                        # Specialty from link or default
                        doc_link = cols[0].find("a")
                        specialty = ""
                        if doc_link and doc_link.get("href"):
                            href = doc_link["href"]
                            # e.g. /doctor/cardiac-surgeon/bikram-k-mohanty
                            m_sp = re.search(r"/doctor/([^/]+)/", href)
                            if m_sp:
                                specialty = m_sp.group(1).replace("-", " ").title()

                        comp_flag = ComplianceFilter.check_compliance(
                            "Telemedicine Consultation", specialty, name_text
                        )

                        costs.append(
                            {
                                "treatment_name": "Telemedicine Consultation",
                                "specialty": specialty,
                                "provider_name": name_text,
                                "city": "India",
                                "min_cost_usd": val,
                                "max_cost_usd": val,
                                "is_estimate": True,
                                "source_url": source_url,
                                "retrieved_at": retrieved_at,
                                "source_tier": "Tier 2",
                                "verification_status": "Unverified (scraped)",
                                "compliance_flag": comp_flag,
                            }
                        )
        return costs


# ---------------------------------------------------------------------------
# Orchestrator Scraper Class
# ---------------------------------------------------------------------------
class MedigenceScraper:
    """Async scraper coordinating Playwright sessions and data compilation."""

    def __init__(
        self,
        pages: int = 2,
        max_clicks: int = 5,
        output_dir: str = "./data",
        headless: bool = True,
    ):
        self.pages = pages
        self.max_clicks = max_clicks
        self.output_dir = output_dir
        self.headless = headless

        self.hospitals_data: List[Dict] = []
        self.doctors_data: List[Dict] = []
        self.treatment_costs_data: List[Dict] = []

    async def crawl_hospitals(self, browser: Browser) -> None:
        """Crawl the India hospitals directory across specified pages."""
        context = await browser.new_context(
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            ),
            viewport={"width": 1280, "height": 800},
        )
        await setup_route_interceptor(context)
        page = await context.new_page()

        try:
            for page_num in range(1, self.pages + 1):
                url = HOSPITALS_URL_TEMPLATE.format(page=page_num)
                logger.info(f"\n[Hospitals] Navigating to page {page_num}: {url}")
                retrieved_at = datetime.now(timezone.utc).isoformat()

                try:
                    await page.goto(url, wait_until="networkidle", timeout=60000)
                except Exception as e:
                    logger.error(f"Failed to navigate to {url}: {e}")
                    continue

                # Expand cards dynamically
                await expand_all_cards(page, max_clicks=self.max_clicks)

                # Parse expanded HTML
                html_content = await page.content()
                soup = BeautifulSoup(html_content, "html.parser")
                cards = soup.select(".csrp-hospital-card, div[class*='hospital-card']")
                logger.info(
                    f"[Hospitals] Found {len(cards)} hospital cards on page {page_num}"
                )

                for card in cards:
                    hosp = MedigenceDataParser.parse_hospital_card(
                        card, url, retrieved_at
                    )
                    if hosp and hosp.get("hospital_name"):
                        self.hospitals_data.append(hosp)

                # Also extract any telemedicine cost tables on hospital page
                table_costs = MedigenceDataParser.parse_treatment_costs_from_tables(
                    soup, url, retrieved_at
                )
                if table_costs:
                    logger.info(
                        f"[Hospitals] Extracted {len(table_costs)} cost records from tables on page {page_num}"
                    )
                    self.treatment_costs_data.extend(table_costs)

                # Polite inter-page delay
                if page_num < self.pages:
                    nav_delay = random.uniform(3.0, 5.0)
                    logger.info(
                        f"Inter-page delay: waiting {nav_delay:.2f}s before page {page_num + 1}..."
                    )
                    await asyncio.sleep(nav_delay)
        finally:
            await context.close()

    async def crawl_doctors(self, browser: Browser) -> None:
        """Crawl the India doctors directory across specified pages."""
        context = await browser.new_context(
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            ),
            viewport={"width": 1280, "height": 800},
        )
        await setup_route_interceptor(context)
        page = await context.new_page()

        try:
            for page_num in range(1, self.pages + 1):
                url = DOCTORS_URL_TEMPLATE.format(page=page_num)
                logger.info(f"\n[Doctors] Navigating to page {page_num}: {url}")
                retrieved_at = datetime.now(timezone.utc).isoformat()

                try:
                    await page.goto(url, wait_until="networkidle", timeout=60000)
                except Exception as e:
                    logger.error(f"Failed to navigate to {url}: {e}")
                    continue

                # Expand cards dynamically
                await expand_all_cards(page, max_clicks=self.max_clicks)

                # Parse expanded HTML
                html_content = await page.content()
                soup = BeautifulSoup(html_content, "html.parser")
                cards = soup.select(".dsrp-doctor-card, div[class*='doctor-card']")
                logger.info(
                    f"[Doctors] Found {len(cards)} doctor cards on page {page_num}"
                )

                for card in cards:
                    doc = MedigenceDataParser.parse_doctor_card(card, url, retrieved_at)
                    if doc and doc.get("doctor_name"):
                        self.doctors_data.append(doc)

                        # Extract consultation cost into treatment_costs
                        cost_item = (
                            MedigenceDataParser.parse_treatment_costs_from_doctor(
                                card, doc, url, retrieved_at
                            )
                        )
                        if cost_item:
                            self.treatment_costs_data.append(cost_item)

                # Polite inter-page delay
                if page_num < self.pages:
                    nav_delay = random.uniform(3.0, 5.0)
                    logger.info(
                        f"Inter-page delay: waiting {nav_delay:.2f}s before page {page_num + 1}..."
                    )
                    await asyncio.sleep(nav_delay)
        finally:
            await context.close()

    def save_and_verify_csvs(self) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
        """
        Deduplicates, validates schema compliance, and exports to CSV:
          - hospitals.csv
          - doctors.csv
          - treatment_costs.csv
        """
        os.makedirs(self.output_dir, exist_ok=True)

        # 1. Hospitals CSV
        hosp_cols = [
            "hospital_name",
            "city",
            "country",
            "accreditations",
            "bed_count",
            "procedures_count",
            "public_rating",
            "public_review_count",
            "image_url",
            "profile_url",
            "source_url",
            "retrieved_at",
            "source_tier",
            "verification_status",
            "compliance_flag",
        ]
        df_hosp = pd.DataFrame(self.hospitals_data)
        if df_hosp.empty:
            df_hosp = pd.DataFrame(columns=hosp_cols)
        else:
            # Reorder / ensure columns exist
            for c in hosp_cols:
                if c not in df_hosp.columns:
                    df_hosp[c] = ""
            df_hosp = df_hosp[hosp_cols]
            # Deduplicate by (hospital_name, city)
            initial_len = len(df_hosp)
            df_hosp = df_hosp.drop_duplicates(
                subset=["hospital_name", "city"], keep="first"
            )
            logger.info(
                f"[Deduplication] Hospitals: {initial_len} -> {len(df_hosp)} unique records"
            )

        hosp_path = os.path.join(self.output_dir, "hospitals.csv")
        df_hosp.to_csv(hosp_path, index=False, encoding="utf-8")
        logger.info(f"Saved hospitals data to: {hosp_path}")

        # 2. Doctors CSV
        doc_cols = [
            "doctor_name",
            "specialty",
            "sub_specialty",
            "qualifications",
            "years_of_experience",
            "hospital_affiliation",
            "city",
            "country",
            "languages_spoken",
            "areas_of_expertise",
            "teleconsult_fee_usd",
            "image_url",
            "profile_url",
            "source_url",
            "retrieved_at",
            "source_tier",
            "verification_status",
            "compliance_flag",
        ]
        df_doc = pd.DataFrame(self.doctors_data)
        if df_doc.empty:
            df_doc = pd.DataFrame(columns=doc_cols)
        else:
            for c in doc_cols:
                if c not in df_doc.columns:
                    df_doc[c] = ""
            df_doc = df_doc[doc_cols]
            # Deduplicate by (doctor_name, hospital_affiliation)
            initial_len = len(df_doc)
            df_doc = df_doc.drop_duplicates(
                subset=["doctor_name", "hospital_affiliation"], keep="first"
            )
            logger.info(
                f"[Deduplication] Doctors: {initial_len} -> {len(df_doc)} unique records"
            )

        doc_path = os.path.join(self.output_dir, "doctors.csv")
        df_doc.to_csv(doc_path, index=False, encoding="utf-8")
        logger.info(f"Saved doctors data to: {doc_path}")

        # 3. Treatment Costs CSV
        cost_cols = [
            "treatment_name",
            "specialty",
            "provider_name",
            "city",
            "min_cost_usd",
            "max_cost_usd",
            "is_estimate",
            "source_url",
            "retrieved_at",
            "source_tier",
            "verification_status",
            "compliance_flag",
        ]
        df_cost = pd.DataFrame(self.treatment_costs_data)
        if df_cost.empty:
            df_cost = pd.DataFrame(columns=cost_cols)
        else:
            for c in cost_cols:
                if c not in df_cost.columns:
                    df_cost[c] = ""
            df_cost = df_cost[cost_cols]
            # Deduplicate by (treatment_name, provider_name, city)
            initial_len = len(df_cost)
            df_cost = df_cost.drop_duplicates(
                subset=["treatment_name", "provider_name", "city"], keep="first"
            )
            logger.info(
                f"[Deduplication] Treatment Costs: {initial_len} -> {len(df_cost)} unique records"
            )

        cost_path = os.path.join(self.output_dir, "treatment_costs.csv")
        df_cost.to_csv(cost_path, index=False, encoding="utf-8")
        logger.info(f"Saved treatment costs data to: {cost_path}")

        return df_hosp, df_doc, df_cost

    async def run(self) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
        """Executes the full crawl pipeline."""
        logger.info(
            f"Starting Medigence India Crawl (pages={self.pages}, max_clicks={self.max_clicks}, output_dir={self.output_dir})"
        )
        async with async_playwright() as p:
            browser = await p.chromium.launch(
                headless=self.headless,
                args=["--disable-blink-features=AutomationControlled"],
            )
            try:
                await self.crawl_hospitals(browser)
                # Polite gap between hospitals and doctors directory
                gap = random.uniform(3.0, 5.0)
                logger.info(f"Waiting {gap:.2f}s before starting doctors directory crawl...")
                await asyncio.sleep(gap)
                await self.crawl_doctors(browser)
            finally:
                await browser.close()

        df_hosp, df_doc, df_cost = self.save_and_verify_csvs()
        return df_hosp, df_doc, df_cost


# ---------------------------------------------------------------------------
# CLI Entrypoint
# ---------------------------------------------------------------------------
def main():
    parser = argparse.ArgumentParser(
        description="Medigence India Hospitals & Doctors Web Scraper"
    )
    parser.add_argument(
        "--pages",
        type=int,
        default=2,
        help="Number of directory pages to crawl (default: 2)",
    )
    parser.add_argument(
        "--max-clicks",
        type=int,
        default=5,
        help="Maximum 'Load More' button clicks per page (default: 5)",
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default="./data",
        help="Directory to save exported CSV files (default: ./data)",
    )
    parser.add_argument(
        "--headless",
        action="store_true",
        default=True,
        help="Run browser in headless mode (default: True)",
    )
    args = parser.parse_args()

    scraper = MedigenceScraper(
        pages=args.pages,
        max_clicks=args.max_clicks,
        output_dir=args.output_dir,
        headless=args.headless,
    )

    df_hosp, df_doc, df_cost = asyncio.run(scraper.run())

    # Print summary & verification output
    print("\n" + "=" * 80)
    print("CRAWL VERIFICATION SUMMARY")
    print("=" * 80)
    print(f"Total Unique Hospitals Extracted:       {len(df_hosp)}")
    print(f"Total Unique Doctors Extracted:         {len(df_doc)}")
    print(f"Total Unique Treatment Costs Extracted: {len(df_cost)}")
    print("=" * 80)

    print("\n--- FIRST 5 ROWS: hospitals.csv ---")
    if not df_hosp.empty:
        print(df_hosp.head(5).to_string())
    else:
        print("Empty DataFrame")

    print("\n--- FIRST 5 ROWS: doctors.csv ---")
    if not df_doc.empty:
        print(df_doc.head(5).to_string())
    else:
        print("Empty DataFrame")

    print("\n--- FIRST 5 ROWS: treatment_costs.csv ---")
    if not df_cost.empty:
        print(df_cost.head(5).to_string())
    else:
        print("Empty DataFrame")


if __name__ == "__main__":
    main()
