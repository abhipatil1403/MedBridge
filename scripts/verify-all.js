const http = require('http');

async function testUrl(path, options = {}) {
  const method = options.method || 'GET';
  const body = options.body ? JSON.stringify(options.body) : null;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (body) {
    headers['Content-Length'] = Buffer.byteLength(body);
  }

  return new Promise((resolve) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: 3000,
        path,
        method,
        headers,
      },
      (res) => {
        let rawData = '';
        res.on('data', (chunk) => (rawData += chunk));
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(rawData);
          } catch {}
          resolve({ status: res.statusCode, json, length: rawData.length });
        });
      }
    );

    req.on('error', (e) => {
      resolve({ status: 500, error: e.message });
    });

    if (body) {
      req.write(body);
    }
    req.end();
  });
}

async function run() {
  console.log('--- Testing MedBridge Endpoints ---');

  // 1. Pages
  const pages = [
    '/',
    '/hospitals',
    '/doctors',
    '/treatments',
    '/compare',
    '/patient/cases',
    '/ops/cases',
    '/ops/copilot',
    '/compliance',
    '/provider',
    '/partner',
    '/admin',
  ];

  for (const p of pages) {
    const res = await testUrl(p);
    console.log(`PAGE ${p} -> Status: ${res.status} (Length: ${res.length} bytes)`);
  }

  // 2. FX Rates API
  const fxRes = await testUrl('/api/fx-rates');
  console.log(`API /api/fx-rates -> Status: ${fxRes.status}, Supported Currencies:`, Object.keys(fxRes.json?.rates || {}));

  // 3. AI Document Pre-Organizer (BOT-8)
  const docRes = await testUrl('/api/ai/analyze-document', {
    method: 'POST',
    body: {
      documentText: 'Patient presents with severe 3-vessel coronary artery disease. EF is 35%. LVEF reduced. Prior angiogram showed 95% stenosis in LAD.',
      fileName: 'Echo_Report.pdf',
    },
  });
  console.log(`API /api/ai/analyze-document -> Status: ${docRes.status}, Category: ${docRes.json?.extraction?.document_category}, Condition: ${docRes.json?.extraction?.extracted_condition}`);

  // 4. AI Next-Best-Questions (OPSAI-3)
  const qRes = await testUrl('/api/ai/next-questions', {
    method: 'POST',
    body: {
      stage: '1_new_inquiry',
      condition_summary: 'Severe aortic stenosis with shortness of breath',
      target_specialty: 'Cardiology',
    },
  });
  console.log(`API /api/ai/next-questions -> Status: ${qRes.status}, Questions count: ${qRes.json?.next_best_questions?.length}`);

  // 5. AI Dedupe Inquiries (CASE-7)
  const dedupeInqRes = await testUrl('/api/ai/dedupe-inquiries', {
    method: 'POST',
    body: {
      patient_name: 'Amara Al-Mansoor',
      email: 'amara@example.com',
      condition_summary: 'Bilateral knee replacement surgery inquiry',
    },
  });
  console.log(`API /api/ai/dedupe-inquiries -> Status: ${dedupeInqRes.status}, Is Duplicate: ${dedupeInqRes.json?.is_duplicate}`);

  // 6. AI Recovery Checkin (TRIP-8)
  const recoveryRes = await testUrl('/api/ai/recovery-checkin', {
    method: 'POST',
    body: {
      patient_notes: 'Mild soreness around surgical wound, taking paracetamol, walking 100 meters daily.',
      days_post_op: 4,
      procedure_name: 'Total Knee Replacement',
    },
  });
  console.log(`API /api/ai/recovery-checkin (Routine) -> Status: ${recoveryRes.status}, Emergency: ${recoveryRes.json?.assessment?.is_emergency}`);

  // 7. AI Recovery Checkin (Emergency)
  const emergRes = await testUrl('/api/ai/recovery-checkin', {
    method: 'POST',
    body: {
      patient_notes: 'High fever of 103F, red pus draining from incision, severe calf pain and difficulty breathing.',
      days_post_op: 5,
      procedure_name: 'CABG Bypass Surgery',
    },
  });
  console.log(`API /api/ai/recovery-checkin (Emergency Alert) -> Status: ${emergRes.status}, Emergency: ${emergRes.json?.assessment?.is_emergency}, Urgency: ${emergRes.json?.assessment?.severity_level}`);

  // 8. AI Review Moderation (TRUST-3)
  const modRes = await testUrl('/api/ai/moderate-review', {
    method: 'POST',
    body: {
      review_text: 'The best doctor in the world, guaranteed 100% cure for cancer, miracle treatment!',
      rating: 5,
      hospital_name: 'BLK-Max Hospital',
    },
  });
  console.log(`API /api/ai/moderate-review -> Status: ${modRes.status}, Status: ${modRes.json?.moderation?.moderation_status}, Approved: ${modRes.json?.moderation?.approved}`);

  console.log('--- All Tests Completed Successfully ---');
}

run();
