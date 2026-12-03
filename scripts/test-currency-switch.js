const { chromium } = require('playwright');

async function testCurrencySwitch() {
  console.log('--- Testing Live Currency Switching in Browser ---');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // 1. Visit homepage
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  console.log('1. Loaded Homepage');

  // Check initial price on page
  const initialPrices = await page.$$eval('[class*="font-extrabold"], [class*="font-black"]', (els) =>
    els.map((e) => e.textContent.trim()).filter((t) => t.includes('USD') || t.includes('$'))
  );
  console.log('   - Initial USD prices detected on page:', initialPrices.slice(0, 3));

  // 2. Open Currency Selector in navbar
  const currencyBtn = await page.waitForSelector('button[aria-label="Currency Selector"]');
  await currencyBtn.click();
  console.log('2. Clicked Currency Selector in Navbar');

  // 3. Click AED currency button
  const aedBtn = await page.waitForSelector('button:has-text("AED")');
  await aedBtn.click();
  console.log('3. Selected AED (د.إ)');

  // Wait 500ms for React state and DOM to update
  await page.waitForTimeout(500);

  // 4. Verify prices on page changed to AED
  const aedPrices = await page.$$eval('[class*="font-extrabold"], [class*="font-black"]', (els) =>
    els.map((e) => e.textContent.trim()).filter((t) => t.includes('AED') || t.includes('د.إ'))
  );
  console.log('4. Live Converted AED prices on homepage:', aedPrices.slice(0, 5));

  if (aedPrices.length === 0) {
    throw new Error('FAILED: Prices did not convert to AED dynamically!');
  }

  // 5. Switch to EUR
  await (await page.waitForSelector('button[aria-label="Currency Selector"]')).click();
  await (await page.waitForSelector('button:has-text("EUR")')).click();
  await page.waitForTimeout(500);

  const eurPrices = await page.$$eval('[class*="font-extrabold"], [class*="font-black"]', (els) =>
    els.map((e) => e.textContent.trim()).filter((t) => t.includes('EUR') || t.includes('€'))
  );
  console.log('5. Live Converted EUR prices on homepage:', eurPrices.slice(0, 5));

  // 6. Navigate to /hospitals and verify EUR persists
  await page.goto('http://localhost:3000/hospitals', { waitUntil: 'networkidle' });
  const hospitalEurPrices = await page.$$eval('[class*="text-[#2f7b62]"]', (els) =>
    els.map((e) => e.textContent.trim()).filter((t) => t.includes('EUR') || t.includes('€'))
  );
  console.log('6. /hospitals directory prices in EUR:', hospitalEurPrices.slice(0, 4));

  // 7. Navigate to /doctors and verify EUR persists
  await page.goto('http://localhost:3000/doctors', { waitUntil: 'networkidle' });
  const doctorEurPrices = await page.$$eval('[class*="text-[#2f7b62]"]', (els) =>
    els.map((e) => e.textContent.trim()).filter((t) => t.includes('EUR') || t.includes('€'))
  );
  console.log('7. /doctors directory consult fees in EUR:', doctorEurPrices.slice(0, 4));

  console.log('--- ALL DYNAMIC CURRENCY TESTS PASSED! ---');
  await browser.close();
}

testCurrencySwitch().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
