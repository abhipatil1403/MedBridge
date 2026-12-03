import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

const BASE_URL = 'http://localhost:3000';

async function runVerification() {
  console.log('====================================================');
  console.log('MedBridge India: Automated Full Verification Suite');
  console.log('====================================================');

  const results: Record<string, string> = {};

  // 1. Health check
  try {
    const res = await fetch(`${BASE_URL}/api/health`);
    const data = await res.json();
    console.log('[1/8] /api/health:', res.status, data.status, `hospitals=${data.services?.database?.hospitals_indexed}`);
    results['health'] = res.status === 200 && data.status === 'ok' ? 'PASS' : `FAIL (${res.status})`;
  } catch (err: any) {
    results['health'] = `FAIL: ${err.message}`;
  }

  // 2. Legal pages
  for (const page of ['/privacy-policy', '/terms-of-service', '/medical-disclaimer', '/cost-comparison']) {
    try {
      const res = await fetch(`${BASE_URL}${page}`);
      console.log(`[2/8] ${page}:`, res.status);
      results[page] = res.status === 200 ? 'PASS' : `FAIL (${res.status})`;
    } catch (err: any) {
      results[page] = `FAIL: ${err.message}`;
    }
  }

  // 3. Robots.txt and Sitemap.xml
  try {
    const robotsRes = await fetch(`${BASE_URL}/robots.txt`);
    const robotsText = await robotsRes.text();
    const hasSitemap = robotsText.includes('sitemap.xml');
    console.log('[3/8] /robots.txt:', robotsRes.status, `hasSitemap=${hasSitemap}`);
    results['robots.txt'] = robotsRes.status === 200 && hasSitemap ? 'PASS' : `FAIL (${robotsRes.status})`;

    const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
    const sitemapText = await sitemapRes.text();
    const hasHospitals = sitemapText.includes('/hospital/');
    console.log('[3/8] /sitemap.xml:', sitemapRes.status, `hasHospitals=${hasHospitals}`);
    results['sitemap.xml'] = sitemapRes.status === 200 && hasHospitals ? 'PASS' : `FAIL (${sitemapRes.status})`;
  } catch (err: any) {
    results['seo'] = `FAIL: ${err.message}`;
  }

  // 4. WhatsApp Webhook
  try {
    const waRes = await fetch(`${BASE_URL}/api/webhooks/whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: '+971501234567',
        sender_name: 'Amara Al-Mansoor',
        message_text: 'Hello coordinator, what time should we arrive at the hospital on Monday?',
      }),
    });
    const waData = await waRes.json();
    console.log('[4/8] /api/webhooks/whatsapp:', waRes.status, `success=${waData.success}`, `matched_case=${waData.case_number}`);
    results['whatsapp_webhook'] = waRes.status === 200 && waData.success ? 'PASS' : `FAIL (${waRes.status})`;
  } catch (err: any) {
    results['whatsapp_webhook'] = `FAIL: ${err.message}`;
  }

  // Helper for cookies
  const getLoginCookies = async (role: string) => {
    const loginRes = await fetch(`${BASE_URL}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const headers = loginRes.headers as any;
    const cookieArray: string[] = headers.getSetCookie ? headers.getSetCookie() : [headers.get('set-cookie') || ''];
    return cookieArray.map((c: string) => c.split(';')[0]).join('; ');
  };

  // 5. Notifications API
  try {
    const patientCookies = await getLoginCookies('patient');
    const notifRes = await fetch(`${BASE_URL}/api/notifications`, {
      headers: { Cookie: patientCookies },
    });
    const notifData = await notifRes.json();
    console.log('[5/8] /api/notifications:', notifRes.status, `unreadCount=${notifData.unreadCount}`, `total=${notifData.notifications?.length}`);
    results['notifications_api'] = notifRes.status === 200 && notifData.notifications?.length > 0 ? 'PASS' : `FAIL (${notifRes.status})`;
  } catch (err: any) {
    results['notifications_api'] = `FAIL: ${err.message}`;
  }

  // 6. DPDP Patient Data Export
  try {
    const patientCookies = await getLoginCookies('patient');
    const exportRes = await fetch(`${BASE_URL}/api/patient/export-data`, {
      headers: { Cookie: patientCookies },
    });
    const exportData = await exportRes.json();
    console.log('[6/8] /api/patient/export-data:', exportRes.status, `cases=${exportData.medical_cases?.length}`, `compliance=${exportData.compliance_standard}`);
    results['dpdp_export'] = exportRes.status === 200 && exportData.compliance_standard ? 'PASS' : `FAIL (${exportRes.status})`;
  } catch (err: any) {
    results['dpdp_export'] = `FAIL: ${err.message}`;
  }

  // 7. DPDP Deletion Request
  try {
    const patientCookies = await getLoginCookies('patient');
    const delRes = await fetch(`${BASE_URL}/api/patient/request-deletion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: patientCookies },
      body: JSON.stringify({ reason: 'Verification suite automated test' }),
    });
    const delData = await delRes.json();
    console.log('[7/8] /api/patient/request-deletion:', delRes.status, `request_id=${delData.request_id}`);
    results['dpdp_deletion'] = delRes.status === 200 && delData.success ? 'PASS' : `FAIL (${delRes.status})`;
  } catch (err: any) {
    results['dpdp_deletion'] = `FAIL: ${err.message}`;
  }

  // 8. Strict Middleware Protection
  try {
    const unauthRes = await fetch(`${BASE_URL}/ops/cases`, { redirect: 'manual' });
    console.log('[8/8] /ops/cases (Unauthenticated redirect):', unauthRes.status, unauthRes.headers.get('location'));
    const isRedirect = unauthRes.status === 307 || unauthRes.status === 308 || unauthRes.status === 302;
    const redirectsToLogin = (unauthRes.headers.get('location') || '').includes('/login');
    results['middleware_protection'] = isRedirect && redirectsToLogin ? 'PASS' : `FAIL (${unauthRes.status})`;
  } catch (err: any) {
    results['middleware_protection'] = `FAIL: ${err.message}`;
  }

  console.log('\n====================================================');
  console.log('SUMMARY OF RESULTS:');
  console.log('====================================================');
  console.table(results);

  const allPassed = Object.values(results).every((r) => r === 'PASS');
  if (allPassed) {
    console.log('\n>>> ALL 8 VERIFICATION CHECKS PASSED PERFECTLY! <<<');
  } else {
    console.error('\n>>> SOME CHECKS FAILED! <<<');
    process.exit(1);
  }
}

runVerification().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
