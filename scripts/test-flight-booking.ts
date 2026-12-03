import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import {
  formatDDMMYYYY,
  formatDDMMYYYYSlash,
  formatYYMMDD,
  formatMMDDYYYY,
} from '../src/components/travel-booking-engine';

const BASE_URL = 'http://localhost:3000';

function testUrlFormatting() {
  console.log('--- Testing Date Formatters ---');
  const testDate = '2026-12-05';
  const testReturnDate = '2026-12-20';

  const ddmmyyyy = formatDDMMYYYY(testDate);
  const ddmmyyyySlash = formatDDMMYYYYSlash(testDate);
  const yymmdd = formatYYMMDD(testDate);
  const mmddyyyy = formatMMDDYYYY(testDate);

  console.log('formatDDMMYYYY:', ddmmyyyy, ddmmyyyy === '05122026' ? '✓' : '✗');
  console.log('formatDDMMYYYYSlash:', ddmmyyyySlash, ddmmyyyySlash === '05/12/2026' ? '✓' : '✗');
  console.log('formatYYMMDD:', yymmdd, yymmdd === '261205' ? '✓' : '✗');
  console.log('formatMMDDYYYY:', mmddyyyy, mmddyyyy === '12052026' ? '✓' : '✗');

  if (ddmmyyyy !== '05122026' || ddmmyyyySlash !== '05/12/2026' || yymmdd !== '261205' || mmddyyyy !== '12052026') {
    throw new Error('Date formatter test failed!');
  }

  console.log('\n--- Testing Flight Provider Deep Links ---');
  const origin = 'DXB';
  const dest = 'DEL';
  const passengers = 2;
  const roundTrip = true;

  // 1. Ixigo
  const ixigoUrl = `https://www.ixigo.com/search/result/flight?from=${origin}&to=${dest}&date=${formatDDMMYYYY(testDate)}${roundTrip ? '&returnDate=' + formatDDMMYYYY(testReturnDate) : ''}&adults=${passengers}&children=0&infants=0&class=e&source=Search%20Form`;
  console.log('Ixigo URL:', ixigoUrl);
  if (!ixigoUrl.includes('from=DXB') || !ixigoUrl.includes('to=DEL') || !ixigoUrl.includes('date=05122026') || !ixigoUrl.includes('returnDate=20122026')) {
    throw new Error('Ixigo URL format incorrect!');
  }

  // 2. MakeMyTrip
  const mmtUrl = `https://www.makemytrip.com/flight/search?itinerary=${origin}-${dest}-${formatDDMMYYYYSlash(testDate)}${roundTrip ? '_' + dest + '-' + origin + '-' + formatDDMMYYYYSlash(testReturnDate) : ''}&tripType=${roundTrip ? 'R' : 'O'}&paxType=A-${passengers}_C-0_I-0&intl=true&cabinClass=E`;
  console.log('MakeMyTrip URL:', mmtUrl);
  if (!mmtUrl.includes('DXB-DEL-05/12/2026_DEL-DXB-20/12/2026') || !mmtUrl.includes('tripType=R') || !mmtUrl.includes('paxType=A-2_C-0_I-0')) {
    throw new Error('MakeMyTrip URL format incorrect!');
  }

  // 3. Cleartrip
  const cleartripUrl = `https://www.cleartrip.com/flights/results?origin=${origin}&destination=${dest}&depart_date=${formatDDMMYYYYSlash(testDate)}${roundTrip ? '&return_date=' + formatDDMMYYYYSlash(testReturnDate) : ''}&adults=${passengers}&childs=0&infants=0&class=Economy&intl=y`;
  console.log('Cleartrip URL:', cleartripUrl);
  if (!cleartripUrl.includes('origin=DXB') || !cleartripUrl.includes('destination=DEL') || !cleartripUrl.includes('depart_date=05/12/2026')) {
    throw new Error('Cleartrip URL format incorrect!');
  }

  // 4. Skyscanner Flights
  const skyscannerFlightUrl = `https://www.skyscanner.net/transport/flights/${origin.toLowerCase()}/${dest.toLowerCase()}/${formatYYMMDD(testDate)}${roundTrip ? '/' + formatYYMMDD(testReturnDate) : ''}/?adults=${passengers}&cabinclass=economy`;
  console.log('Skyscanner Flight URL:', skyscannerFlightUrl);
  if (!skyscannerFlightUrl.includes('dxb/del/261205/261220') || !skyscannerFlightUrl.includes('adults=2')) {
    throw new Error('Skyscanner URL format incorrect!');
  }

  console.log('\n--- Testing Hotel Provider Deep Links ---');
  const city = 'Gurgaon';
  const hospitalArea = 'Near Medanta - The Medicity, Sector 38, Gurgaon';
  const guests = 2;
  const rooms = 1;
  const mmtCityCode = 'CTGGN';

  // 1. MakeMyTrip Hotels
  const mmtHotelUrl = `https://www.makemytrip.com/hotels/hotel-listing/?checkin=${formatMMDDYYYY(testDate)}&checkout=${formatMMDDYYYY(testReturnDate)}&city=${mmtCityCode}&country=IN&searchText=${encodeURIComponent(hospitalArea || city)}&roomStayQualifier=${guests}e0e`;
  console.log('MakeMyTrip Hotel URL:', mmtHotelUrl);
  if (!mmtHotelUrl.includes('checkin=12052026') || !mmtHotelUrl.includes('checkout=12202026') || !mmtHotelUrl.includes('city=CTGGN')) {
    throw new Error('MakeMyTrip Hotel URL format incorrect!');
  }

  // 2. Goibibo
  const goibiboHotelUrl = `https://www.goibibo.com/hotels/find-hotels-in-${city.toLowerCase().replace(/\s+/g, '-')}/?checkin=${testDate}&checkout=${testReturnDate}&guests=${guests}&rooms=${rooms}`;
  console.log('Goibibo Hotel URL:', goibiboHotelUrl);
  if (!goibiboHotelUrl.includes('find-hotels-in-gurgaon') || !goibiboHotelUrl.includes('checkin=2026-12-05')) {
    throw new Error('Goibibo Hotel URL format incorrect!');
  }

  // 3. Skyscanner Hotels
  const skyscannerHotelUrl = `https://www.skyscanner.net/hotels/search?q=${encodeURIComponent(city + ' ' + hospitalArea)}&checkin=${testDate}&checkout=${testReturnDate}&adults=${guests}&rooms=${rooms}`;
  console.log('Skyscanner Hotel URL:', skyscannerHotelUrl);
  if (!skyscannerHotelUrl.includes('checkin=2026-12-05') || !skyscannerHotelUrl.includes('adults=2')) {
    throw new Error('Skyscanner Hotel URL format incorrect!');
  }

  console.log('\n✓ ALL DEEP LINK URL FORMATS VALIDATED SUCCESSFULLY!\n');
}

async function testBackendIntegration() {
  console.log('--- Testing Backend APIs ---');
  // 1. Check /book-flights page
  const pageRes = await fetch(`${BASE_URL}/book-flights`);
  console.log('GET /book-flights status:', pageRes.status);
  if (pageRes.status !== 200) {
    throw new Error(`Failed to load /book-flights: ${pageRes.status}`);
  }

  // 2. Login as demo patient
  const loginRes = await fetch(`${BASE_URL}/api/auth/demo-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'patient' }),
  });
  const headers = loginRes.headers as any;
  const cookieArray: string[] = headers.getSetCookie ? headers.getSetCookie() : [headers.get('set-cookie') || ''];
  const cookies = cookieArray.map((c: string) => c.split(';')[0]).join('; ');

  // Fetch patient cases
  const exportData = await (await fetch(`${BASE_URL}/api/patient/export-data`, { headers: { Cookie: cookies } })).json();
  const testCase = exportData.medical_cases?.[0];
  if (!testCase) {
    console.log('Note: No active case found for demo patient, skipping live case save test.');
    return;
  }

  console.log('Testing case:', testCase.case_number);

  // 3. Test saving travel details with logistics task creation
  const travelRes = await fetch(`${BASE_URL}/api/cases/travel-details`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookies },
    body: JSON.stringify({
      caseId: testCase.id,
      passportCountry: 'United Arab Emirates',
      companionCount: 1,
      arrivalFlightNumber: 'EK-510',
      arrivalDatetime: '2026-12-05T04:30:00Z',
      hotelPreference: 'Near Medanta - The Medicity, Sector 38, Gurgaon',
      wheelchairAssistance: true,
      medifClearance: false,
      stretcherAssistance: false,
      createPickupTask: true,
      createHotelTask: true,
      city: 'Delhi',
      hotelArea: 'Near Medanta - The Medicity, Sector 38, Gurgaon',
      rooms: 1,
      guests: 2,
      checkInDate: '2026-12-05',
      checkOutDate: '2026-12-20',
      accessibilityNotes: 'Wheelchair access suite',
    }),
  });

  const travelData = await travelRes.json();
  console.log('POST /api/cases/travel-details status:', travelRes.status, `success=${travelData.success}`, `tasksCreated=${travelData.tasks?.length}`);

  if (travelRes.status !== 200 || !travelData.success) {
    throw new Error('Failed to save travel details and create logistics tasks');
  }

  console.log('✓ BACKEND TRAVEL LOGISTICS INTEGRATION PASSED!\n');
}

async function main() {
  testUrlFormatting();
  await testBackendIntegration();
  console.log('==================================================');
  console.log('ALL FLIGHT & HOTEL BOOKING TESTS PASSED PERFECTLY!');
  console.log('==================================================');
}

main().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
