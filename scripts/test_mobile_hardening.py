import asyncio
from playwright.async_api import async_playwright

ROUTES = [
    '/',
    '/cost-comparison',
    '/second-opinion',
    '/video-consult',
    '/hospitals',
    '/doctors',
    '/compare',
    '/ops/cases',
]

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={'width': 375, 'height': 667},
            user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1'
        )
        page = await context.new_page()

        print("Testing Mobile 375px Responsiveness across MedBridge India routes...")
        all_passed = True

        for route in ROUTES:
            url = f"http://localhost:3000{route}"
            try:
                response = await page.goto(url, wait_until='domcontentloaded', timeout=10000)
                await page.wait_for_timeout(1000) # Wait 1s for hydration
                status = response.status if response else 0

                overflow_info = await page.evaluate('''() => {
                    const docWidth = document.documentElement.offsetWidth;
                    const scrollWidth = document.documentElement.scrollWidth;
                    const bodyScrollWidth = document.body ? document.body.scrollWidth : 0;
                    return {
                        viewportWidth: window.innerWidth,
                        docWidth,
                        scrollWidth,
                        bodyScrollWidth,
                        hasHorizontalOverflow: scrollWidth > window.innerWidth + 2
                    };
                }''')

                print(f"[{status}] {route} -> Viewport: 375px, ScrollWidth: {overflow_info['scrollWidth']}px, Overflow: {overflow_info['hasHorizontalOverflow']}")
                if overflow_info['hasHorizontalOverflow']:
                    print(f"  WARNING: Potential horizontal overflow on {route}: {overflow_info}")
                    all_passed = False

            except Exception as e:
                print(f"Error testing {route}: {e}")
                all_passed = False

        await browser.close()
        if all_passed:
            print("\nSUCCESS: All routes passed 375px mobile responsiveness check with NO horizontal overflow!")
        else:
            print("\nSOME ROUTES have mobile layout issues to address.")

if __name__ == '__main__':
    asyncio.run(main())
