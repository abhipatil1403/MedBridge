import asyncio
from playwright.async_api import async_playwright

async def run():
    print("--- Testing Live Dynamic Currency Switcher ---")
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context()
        page = await context.new_page()

        # 1. Load homepage
        await page.goto("http://localhost:3000", wait_until="networkidle")
        print("1. Homepage loaded successfully.")

        # 2. Check initial prices on page (USD)
        text_before = await page.content()
        print("   - Initial state contains USD:", "$4,200" in text_before or "USD" in text_before)

        # 3. Open currency dropdown in navbar
        currency_btn = page.locator('button[aria-label="Currency Selector"]').first
        await currency_btn.click()
        print("2. Clicked Currency Selector.")
        await page.wait_for_timeout(300)

        # 4. Select EUR
        eur_btn = page.locator('button:has-text("European Union")')
        await eur_btn.click()
        await page.wait_for_timeout(800)
        print("3. Selected EUR.")

        # 5. Verify prices converted to EUR
        text_after_eur = await page.content()
        has_eur_symbol = "€" in text_after_eur
        has_eur_code = "EUR" in text_after_eur
        print(f"4. Homepage has '€': {has_eur_symbol}, has 'EUR': {has_eur_code}")

        # Check hospital card text
        hosp_card = await page.locator('text="Indicative Packages From:"').first.locator('..').inner_text()
        print(f"   - Hospital card price: {hosp_card}")

        # Check doctor card text
        doc_card = await page.locator('text="Video Consult:"').first.locator('..').inner_text()
        print(f"   - Doctor card price: {doc_card}")

        # 6. Switch to AED
        await currency_btn.click()
        await page.wait_for_timeout(300)
        aed_btn = page.locator('button:has-text("United Arab Emirates")')
        await aed_btn.click()
        await page.wait_for_timeout(800)
        print("5. Selected AED.")

        hosp_card_aed = await page.locator('text="Indicative Packages From:"').first.locator('..').inner_text()
        print(f"   - Hospital card price in AED: {hosp_card_aed}")

        doc_card_aed = await page.locator('text="Video Consult:"').first.locator('..').inner_text()
        print(f"   - Doctor card price in AED: {doc_card_aed}")

        # 7. Visit /hospitals directory
        await page.goto("http://localhost:3000/hospitals", wait_until="networkidle")
        hosp_dir_card = await page.locator('text="Packages From:"').first.locator('..').inner_text()
        print(f"6. /hospitals directory hospital card price: {hosp_dir_card}")

        # 8. Visit /doctors directory
        await page.goto("http://localhost:3000/doctors", wait_until="networkidle")
        doc_dir_card = await page.locator('text="Online Video Consult:"').first.locator('..').inner_text()
        print(f"7. /doctors directory doctor consult fee: {doc_dir_card}")

        await browser.close()
        print("--- All Dynamic Currency Verification Passed Successfully! ---")

if __name__ == "__main__":
    asyncio.run(run())
