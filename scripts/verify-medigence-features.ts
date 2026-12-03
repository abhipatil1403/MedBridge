/**
 * MedBridge India - Consumer Marketplace Feature Verification Script
 * Tests all MediGence-parity routes, dynamic detail pages, and Quote API.
 */

async function testEndpoint(name: string, url: string, expectedStatus = 200) {
  try {
    const res = await fetch(url);
    if (res.status === expectedStatus) {
      console.log(`[PASS] ${name} (${url}) -> ${res.status}`);
      return true;
    } else {
      console.error(`[FAIL] ${name} (${url}) -> Expected ${expectedStatus}, got ${res.status}`);
      return false;
    }
  } catch (err: any) {
    console.error(`[ERR] ${name} (${url}) -> ${err.message}`);
    return false;
  }
}

async function testQuoteApi(baseUrl: string) {
  try {
    const formData = new FormData();
    formData.append('patientName', 'Verification Test Patient');
    formData.append('patientEmail', 'test.verification@medbridge.in');
    formData.append('patientPhone', '+971 50 999 8888');
    formData.append('patientCountry', 'United Arab Emirates');
    formData.append('procedureName', 'Coronary Artery Bypass Graft (CABG)');
    formData.append('targetSpecialty', 'Cardiology');
    formData.append('tier', 'Assisted');
    formData.append('notes', 'Automated regression test verification inquiry');

    const res = await fetch(`${baseUrl}/api/quotes/free-quote`, {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();
    if (res.ok && data.success && data.caseNumber) {
      console.log(`[PASS] Quote API (/api/quotes/free-quote) -> Created Case ${data.caseNumber}`);
      return true;
    } else {
      console.error(`[FAIL] Quote API failed:`, data);
      return false;
    }
  } catch (err: any) {
    console.error(`[ERR] Quote API exception: ${err.message}`);
    return false;
  }
}

async function run() {
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
  console.log(`\n======================================================`);
  console.log(`Running MedBridge India Consumer Feature Verifications`);
  console.log(`Base URL: ${baseUrl}`);
  console.log(`======================================================\n`);

  const results: boolean[] = [];

  // 1. Homepage & Core Consumer Hubs
  results.push(await testEndpoint('Homepage', `${baseUrl}/`));
  results.push(await testEndpoint('Treatments Index', `${baseUrl}/treatments`));
  results.push(await testEndpoint('Hospitals Catalog', `${baseUrl}/hospitals`));
  results.push(await testEndpoint('Doctors Directory', `${baseUrl}/doctors`));
  results.push(await testEndpoint('Cross-Country Cost Comparison', `${baseUrl}/cost-comparison`));
  results.push(await testEndpoint('Flight & Recovery Hotel Search', `${baseUrl}/book-flights`));
  results.push(await testEndpoint('Compare Tray Page', `${baseUrl}/compare`));

  // 2. MediGence 3-Tier Care Packages Matrix Page & Shortcuts
  results.push(await testEndpoint('Care Packages Matrix Page', `${baseUrl}/care-packages`));
  results.push(await testEndpoint('Medical Visa Shortcut', `${baseUrl}/medical-visa`, 200));
  results.push(await testEndpoint('Neuro Rehab Shortcut', `${baseUrl}/neuro-rehab`, 200));

  // 3. Dynamic Procedure Detail Pages
  results.push(await testEndpoint('CABG Heart Bypass Page', `${baseUrl}/treatments/coronary-artery-bypass-graft-cabg`));
  results.push(await testEndpoint('Robotic Knee Replacement Page', `${baseUrl}/treatments/total-knee-replacement`));
  results.push(await testEndpoint('Living Donor Liver Transplant Page', `${baseUrl}/treatments/living-donor-liver-transplantation`));
  results.push(await testEndpoint('Brain Tumor Microsurgery Page', `${baseUrl}/treatments/brain-tumor-microsurgery`));

  // 4. Dynamic City Hub Pages
  results.push(await testEndpoint('Delhi NCR Hub Page', `${baseUrl}/city/delhi-ncr`));
  results.push(await testEndpoint('Mumbai Medical Hub Page', `${baseUrl}/city/mumbai`));
  results.push(await testEndpoint('Chennai Medical Hub Page', `${baseUrl}/city/chennai`));
  results.push(await testEndpoint('Bangalore Hub Page', `${baseUrl}/city/bangalore`));
  results.push(await testEndpoint('Hyderabad Hub Page', `${baseUrl}/city/hyderabad`));

  // 5. Free Quote API Endpoint with Automatic Case Generation
  results.push(await testQuoteApi(baseUrl));

  const passed = results.filter(Boolean).length;
  const total = results.length;
  console.log(`\n======================================================`);
  console.log(`Verification Summary: ${passed}/${total} Passed (${Math.round((passed / total) * 100)}%)`);
  console.log(`======================================================\n`);

  if (passed !== total) {
    process.exit(1);
  }
}

run();
