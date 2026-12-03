const http = require('http');

async function testEndpoint(path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: 'localhost',
        port: 3000,
        path,
        method: options.method || 'GET',
        headers: options.headers || {},
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body,
          });
        });
      }
    );
    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

async function run() {
  console.log('--- Verifying MedBridge Refactored Platform ---');

  // Wait 1 second for server to initialize
  await new Promise((r) => setTimeout(r, 1000));

  // 1. Homepage
  const homeRes = await testEndpoint('/');
  console.log('1. Homepage status:', homeRes.status);
  const homeHasMintStrip = homeRes.body.includes('105+ JCI & NABH Hospitals');
  const homeHasHeroPills = homeRes.body.includes('Cardiac Bypass (CABG)');
  const homeHasMediGence = homeRes.body.includes('MediGence');
  const homeHasZeroCommission = homeRes.body.includes('0% Commission');

  console.log('   - Has light-mint patient trust strip:', homeHasMintStrip);
  console.log('   - Has interactive specialty pills:', homeHasHeroPills);
  console.log('   - Forbidden "MediGence":', homeHasMediGence ? 'FAIL' : 'PASS (Clean)');
  console.log('   - Forbidden "0% Commission":', homeHasZeroCommission ? 'FAIL' : 'PASS (Clean)');

  // 2. Omnisearch API
  const searchRes = await testEndpoint('/api/search?q=CABG');
  console.log('2. /api/search?q=CABG status:', searchRes.status);
  try {
    const searchJson = JSON.parse(searchRes.body);
    console.log('   - Treatments matched:', searchJson.treatments?.length || 0);
    console.log('   - Hospitals matched:', searchJson.hospitals?.length || 0);
    console.log('   - Doctors matched:', searchJson.doctors?.length || 0);
  } catch (e) {
    console.log('   - Search response parsing error:', e.message);
  }

  // 3. Tabbed Search Page
  const searchPageRes = await testEndpoint('/search?q=CABG');
  console.log('3. /search?q=CABG page status:', searchPageRes.status);

  // 4. Login Page
  const loginRes = await testEndpoint('/login');
  console.log('4. /login page status:', loginRes.status);
  console.log('   - Has demo persona cards:', loginRes.body.includes('Amara Al-Mansoor'));

  // 5. Signup Page
  const signupRes = await testEndpoint('/signup');
  console.log('5. /signup page status:', signupRes.status);
  console.log('   - Has multi-role tabs:', signupRes.body.includes('Hospital / Doctor'));

  // 6. Profile Page
  const profileRes = await testEndpoint('/profile');
  console.log('6. /profile page status:', profileRes.status);

  // 7. Auth: Guest current-user
  const guestUserRes = await testEndpoint('/api/auth/current-user');
  console.log('7. Guest /api/auth/current-user status:', guestUserRes.status);
  const guestJson = JSON.parse(guestUserRes.body);
  console.log('   - isAuthenticated:', guestJson.isAuthenticated);

  // 8. Auth: Demo Switch to patient
  const switchRes = await testEndpoint('/api/auth/demo-switch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'patient' }),
  });
  console.log('8. /api/auth/demo-switch (patient) status:', switchRes.status);
  const setCookie = switchRes.headers['set-cookie'];
  const cookieStr = Array.isArray(setCookie) ? setCookie.map((c) => c.split(';')[0]).join('; ') : '';

  // 9. Auth: current-user with cookie
  const authUserRes = await testEndpoint('/api/auth/current-user', {
    headers: { Cookie: cookieStr },
  });
  console.log('9. Authenticated /api/auth/current-user status:', authUserRes.status);
  const authJson = JSON.parse(authUserRes.body);
  console.log('   - isAuthenticated:', authJson.isAuthenticated);
  console.log('   - User full_name:', authJson.profile?.full_name);
  console.log('   - User role:', authJson.profile?.role);

  // 10. Auth: Logout
  const logoutRes = await testEndpoint('/api/auth/logout', {
    method: 'POST',
    headers: { Cookie: cookieStr },
  });
  console.log('10. /api/auth/logout status:', logoutRes.status);

  console.log('--- Verification Complete ---');
}

run().catch(console.error);
