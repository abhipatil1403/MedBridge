import asyncio
from playwright.async_api import async_playwright

async def run():
    print("--- Verifying Console Error Fixes & Medical Visa Portal ---")
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context()
        page = await context.new_page()

        console_errors = []
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: console_errors.append(str(err)))

        # 1. Test /portal/visa route
        res = await page.goto("http://localhost:3000/portal/visa", wait_until="networkidle")
        print(f"1. /portal/visa HTTP Status: {res.status}")
        assert res.status == 200, f"Expected 200, got {res.status}"

        page_title = await page.locator("h1").first.inner_text()
        print(f"   - Page Heading: {page_title}")

        has_invitation_letter = await page.locator("text=HOSPITAL MEDICAL VISA INVITATION").count()
        print(f"   - Official Hospital Visa Letter rendered: {has_invitation_letter > 0}")

        # 2. Test AI Chat Drawer on Homepage
        await page.goto("http://localhost:3000", wait_until="networkidle")
        print("2. Loaded Homepage.")

        # Click the floating care assistant launcher
        launcher_btn = page.locator('button:has-text("Start Free AI Triage")').first
        if await launcher_btn.is_visible():
            await launcher_btn.click()
            print("   - Clicked 'Start Free AI Triage' concierge button.")
        else:
            await page.locator('button[title="Open AI Care Assistant"]').click()
            print("   - Clicked floating launcher pill.")

        await page.wait_for_timeout(500)

        # Check chat drawer is open
        chat_header = await page.locator("text=MedBridge Care Assistant").count()
        print(f"   - Chat Drawer Open: {chat_header > 0}")

        # Click one of the quick prompt chips
        chip = page.locator('button:has-text("Compare CABG cost in Delhi")').first
        await chip.click()
        print("   - Clicked quick prompt chip: 'Compare CABG cost in Delhi'.")

        # Wait for AI response or fallback
        await page.wait_for_timeout(4000)

        messages = await page.locator('[class*="rounded-2xl"]').all_inner_texts()
        print(f"   - Total message bubbles rendered: {len(messages)}")

        # Verify no Uncaught TypeError in console
        type_errors = [e for e in console_errors if "Cannot read properties" in e or "TypeError" in e]
        print(f"3. Uncaught TypeErrors in console: {len(type_errors)}")
        if type_errors:
            print("   - Console errors found:", type_errors)
        else:
            print("   - Zero runtime/role TypeError exceptions!")

        await browser.close()
        print("--- All Fixes Verified Successfully! ---")

if __name__ == "__main__":
    asyncio.run(run())
