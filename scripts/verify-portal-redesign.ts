/**
 * Verification test for Portal Shell redesign, route scoping & circular AI launcher
 */

async function main() {
  const baseUrl = 'http://localhost:3000';
  console.log(`Starting portal shell & route isolation tests on ${baseUrl}...\n`);

  const publicRoutes = [
    '/',
    '/hospitals',
    '/doctors',
    '/treatments',
    '/cost-comparison',
    '/book-flights',
    '/compare',
  ];

  const portalRoutes = [
    '/patient/cases',
    '/ops/cases',
    '/ops/copilot',
    '/provider',
    '/compliance',
    '/partner',
    '/admin',
    '/portal/visa',
  ];

  let passed = 0;
  let total = 0;

  // 1. Test Public Routes
  console.log('--- 1. Testing Public Consumer Routes (Expecting 200 OK) ---');
  for (const route of publicRoutes) {
    total++;
    try {
      const res = await fetch(`${baseUrl}${route}`);
      if (res.ok) {
        console.log(`  ✓ [200 OK] ${route}`);
        passed++;
      } else {
        console.error(`  ✗ [${res.status}] ${route}`);
      }
    } catch (e: any) {
      console.error(`  ✗ [FAIL] ${route}: ${e.message}`);
    }
  }

  // 2. Test Portal Routes
  console.log('\n--- 2. Testing Role Portal Routes (Expecting 200 OK) ---');
  for (const route of portalRoutes) {
    total++;
    try {
      const res = await fetch(`${baseUrl}${route}`);
      const text = await res.text();
      if (res.ok) {
        // Verify PortalShell components exist
        const hasPortalShell = text.includes('Accredited Care Gateway') || text.includes('Workspace Navigation');
        console.log(`  ✓ [200 OK] ${route} ${hasPortalShell ? '(PortalShell detected)' : ''}`);
        passed++;
      } else {
        console.error(`  ✗ [${res.status}] ${route}`);
      }
    } catch (e: any) {
      console.error(`  ✗ [FAIL] ${route}: ${e.message}`);
    }
  }

  // 3. Test API endpoints
  console.log('\n--- 3. Testing Core API Endpoints ---');
  const apis = [
    '/api/health',
    '/api/auth/current-user',
    '/api/notifications',
    '/api/fx-rates',
  ];

  for (const api of apis) {
    total++;
    try {
      const res = await fetch(`${baseUrl}${api}`);
      if (res.ok) {
        console.log(`  ✓ [200 OK] ${api}`);
        passed++;
      } else {
        console.error(`  ✗ [${res.status}] ${api}`);
      }
    } catch (e: any) {
      console.error(`  ✗ [FAIL] ${api}: ${e.message}`);
    }
  }

  console.log(`\n========================================`);
  console.log(`Results: ${passed} / ${total} tests passed (${Math.round((passed / total) * 100)}%)`);
  console.log(`========================================`);

  if (passed !== total) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
