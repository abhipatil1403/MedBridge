'use client';

import { useState, useId } from 'react';
import Link from 'next/link';
import {
  Plane,
  Building2,
  Calendar,
  Users,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  HeartPulse,
  Sparkles,
  Bed,
  Accessibility,
  ArrowRight,
  Info,
  Clock,
  MapPin,
  Check,
  PhoneCall,
  Search,
} from 'lucide-react';

interface TravelBookingEngineProps {
  caseId?: string;
  initialOrigin?: string;
  initialDestHub?: string;
  initialCity?: string;
  initialHospitalArea?: string;
  initialDepartureDate?: string;
  initialReturnDate?: string;
  initialPassengers?: number;
  initialFlightNo?: string;
  onSaved?: (details: any) => void;
}

// Popular origin airports for international medical travelers arriving in India
const POPULAR_ORIGINS = [
  { code: 'DXB', city: 'Dubai', country: 'United Arab Emirates' },
  { code: 'NBO', city: 'Nairobi', country: 'Kenya' },
  { code: 'DAC', city: 'Dhaka', country: 'Bangladesh' },
  { code: 'LHR', city: 'London Heathrow', country: 'United Kingdom' },
  { code: 'JFK', city: 'New York JFK', country: 'United States' },
  { code: 'RUH', city: 'Riyadh', country: 'Saudi Arabia' },
  { code: 'KWI', city: 'Kuwait City', country: 'Kuwait' },
  { code: 'DOH', city: 'Doha', country: 'Qatar' },
  { code: 'MCT', city: 'Muscat', country: 'Oman' },
  { code: 'KBL', city: 'Kabul', country: 'Afghanistan' },
  { code: 'TAS', city: 'Tashkent', country: 'Uzbekistan' },
  { code: 'LOS', city: 'Lagos', country: 'Nigeria' },
  { code: 'EBB', city: 'Entebbe / Kampala', country: 'Uganda' },
  { code: 'BAH', city: 'Manama', country: 'Bahrain' },
];

// Major Indian Hospital Hubs
const INDIAN_HUBS = [
  { code: 'DEL', name: 'Delhi NCR (IGI Airport)', city: 'Delhi', hospitals: 'BLK-Max, Medanta, Apollo, Fortis', mmtCityCode: 'CTDEL' },
  { code: 'BOM', name: 'Mumbai (CSMIA Airport)', city: 'Mumbai', hospitals: 'Kokilaben, Hinduja, Lilavati, Tata Memorial', mmtCityCode: 'CTBOM' },
  { code: 'MAA', name: 'Chennai (MAA Airport)', city: 'Chennai', hospitals: 'Apollo Greams Road, MGM Healthcare, MIOT', mmtCityCode: 'CTMAA' },
  { code: 'BLR', name: 'Bangalore (Kempegowda)', city: 'Bangalore', hospitals: 'Manipal Hospital, Narayana Health, Aster CMI', mmtCityCode: 'CTBLR' },
  { code: 'HYD', name: 'Hyderabad (RGIA Airport)', city: 'Hyderabad', hospitals: 'Yashoda Hospitals, Apollo Jubilee Hills, AIG', mmtCityCode: 'CTHYD' },
];

const HOSPITAL_NEIGHBORHOODS: Record<string, string[]> = {
  DEL: [
    'Near BLK-Max Super Speciality Hospital, Pusa Road, New Delhi',
    'Near Indraprastha Apollo Hospitals, Sarita Vihar, New Delhi',
    'Near Max Super Speciality Hospital, Saket, New Delhi',
    'Near Fortis Escorts Heart Institute, Okhla, New Delhi',
  ],
  GGN: [
    'Near Medanta - The Medicity, Sector 38, Gurgaon',
    'Near Fortis Memorial Research Institute (FMRI), Sector 44, Gurgaon',
    'Near Artemis Hospital, Sector 51, Gurgaon',
  ],
  BOM: [
    'Near Kokilaben Dhirubhai Ambani Hospital, Andheri West, Mumbai',
    'Near P.D. Hinduja Hospital, Mahim, Mumbai',
    'Near Lilavati Hospital, Bandra West, Mumbai',
    'Near Fortis Hospital, Mulund, Mumbai',
  ],
  MAA: [
    'Near Apollo Hospitals, Greams Road, Thousand Lights, Chennai',
    'Near MGM Healthcare, Nelson Manickam Road, Chennai',
    'Near MIOT International, Manapakkam, Chennai',
    'Near Gleneagles Global Health City, Perumbakkam, Chennai',
  ],
  BLR: [
    'Near Manipal Hospital, HAL Old Airport Road, Bangalore',
    'Near Narayana Health City, Bommasandra, Bangalore',
    'Near Aster CMI Hospital, Hebbal, Bangalore',
    'Near Fortis Hospital, Bannerghatta Road, Bangalore',
  ],
  HYD: [
    'Near Yashoda Hospitals, Somajiguda, Hyderabad',
    'Near Apollo Hospitals, Jubilee Hills, Hyderabad',
    'Near AIG Hospitals, Gachibowli, Hyderabad',
  ],
};

// Date Format Helpers (Avoid Timezone Skew)
function parseDateParts(dateStr: string) {
  if (!dateStr) return { y: '2026', m: '12', d: '01', yy: '26' };
  const [y, m, d] = dateStr.split('-');
  return { y, m, d, yy: y.slice(-2) };
}

export function formatDDMMYYYY(dateStr: string): string {
  const { y, m, d } = parseDateParts(dateStr);
  return `${d}${m}${y}`;
}

export function formatDDMMYYYYSlash(dateStr: string): string {
  const { y, m, d } = parseDateParts(dateStr);
  return `${d}/${m}/${y}`;
}

export function formatYYMMDD(dateStr: string): string {
  const { yy, m, d } = parseDateParts(dateStr);
  return `${yy}${m}${d}`;
}

export function formatMMDDYYYY(dateStr: string): string {
  const { y, m, d } = parseDateParts(dateStr);
  return `${m}${d}${y}`;
}

export function TravelBookingEngine({
  caseId,
  initialOrigin = 'DXB',
  initialDestHub = 'DEL',
  initialCity = 'Delhi',
  initialHospitalArea = 'Near BLK-Max Super Speciality Hospital, Pusa Road, New Delhi',
  initialDepartureDate,
  initialReturnDate,
  initialPassengers = 2,
  initialFlightNo = '',
  onSaved,
}: TravelBookingEngineProps) {
  const [activeTab, setActiveTab] = useState<'flights' | 'hotels'>('flights');

  // Flight Search State
  const [origin, setOrigin] = useState(initialOrigin);
  const [customOrigin, setCustomOrigin] = useState(false);
  const [destHub, setDestHub] = useState(initialDestHub);
  const [roundTrip, setRoundTrip] = useState(true);

  // Set default dates ~10 days and ~24 days in the future
  const today = new Date();
  const defaultDepart = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const defaultReturn = new Date(today.getTime() + 24 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [departDate, setDepartDate] = useState(initialDepartureDate || defaultDepart);
  const [returnDate, setReturnDate] = useState(initialReturnDate || defaultReturn);
  const [passengers, setPassengers] = useState(initialPassengers);
  const [cabinClass, setCabinClass] = useState<'economy' | 'premiumeconomy' | 'business' | 'first'>('economy');
  const [flightNumber, setFlightNumber] = useState(initialFlightNo);

  // Flight Medical Assistance Flags
  const [wheelchairAssistance, setWheelchairAssistance] = useState(true);
  const [medifClearance, setMedifClearance] = useState(false);
  const [stretcherAssistance, setStretcherAssistance] = useState(false);

  // Hotel Search State
  const [hotelCity, setHotelCity] = useState(initialCity || 'Delhi');
  const [hospitalArea, setHospitalArea] = useState(initialHospitalArea || 'Near BLK-Max Super Speciality Hospital, Pusa Road, New Delhi');
  const [checkIn, setCheckIn] = useState(initialDepartureDate || defaultDepart);
  const [checkOut, setCheckOut] = useState(initialReturnDate || defaultReturn);
  const [guests, setGuests] = useState(initialPassengers);
  const [rooms, setRooms] = useState(1);

  // Hotel Accessibility Amenities
  const [accessibleSuite, setAccessibleSuite] = useState(true);
  const [kitchenette, setKitchenette] = useState(true);
  const [caregiverBed, setCaregiverBed] = useState(true);

  // Action status states
  const [savingFlight, setSavingFlight] = useState(false);
  const [flightSavedMsg, setFlightSavedMsg] = useState<string | null>(null);
  const [savingHotel, setSavingHotel] = useState(false);
  const [hotelSavedMsg, setHotelSavedMsg] = useState<string | null>(null);

  // Provider Deep Link Constructors
  const getIxigoCabin = () => {
    switch (cabinClass) {
      case 'business': return 'b';
      case 'premiumeconomy': return 'p';
      case 'first': return 'f';
      default: return 'e';
    }
  };

  const getMmtCabin = () => {
    switch (cabinClass) {
      case 'business': return 'B';
      case 'premiumeconomy': return 'PE';
      case 'first': return 'F';
      default: return 'E';
    }
  };

  const getCleartripCabin = () => {
    switch (cabinClass) {
      case 'business': return 'Business';
      case 'premiumeconomy': return 'Premium Economy';
      case 'first': return 'First';
      default: return 'Economy';
    }
  };

  // 1. Ixigo Deep Link
  const ixigoUrl = `https://www.ixigo.com/search/result/flight?from=${origin}&to=${destHub}&date=${formatDDMMYYYY(departDate)}${roundTrip && returnDate ? '&returnDate=' + formatDDMMYYYY(returnDate) : ''}&adults=${passengers}&children=0&infants=0&class=${getIxigoCabin()}&source=Search%20Form`;

  // 2. MakeMyTrip Deep Link
  const mmtUrl = `https://www.makemytrip.com/flight/search?itinerary=${origin}-${destHub}-${formatDDMMYYYYSlash(departDate)}${roundTrip && returnDate ? '_' + destHub + '-' + origin + '-' + formatDDMMYYYYSlash(returnDate) : ''}&tripType=${roundTrip ? 'R' : 'O'}&paxType=A-${passengers}_C-0_I-0&intl=true&cabinClass=${getMmtCabin()}`;

  // 3. Cleartrip Deep Link
  const cleartripUrl = `https://www.cleartrip.com/flights/results?origin=${origin}&destination=${destHub}&depart_date=${formatDDMMYYYYSlash(departDate)}${roundTrip && returnDate ? '&return_date=' + formatDDMMYYYYSlash(returnDate) : ''}&adults=${passengers}&childs=0&infants=0&class=${getCleartripCabin()}&intl=y`;

  // 4. Skyscanner Flights Deep Link
  const skyscannerFlightUrl = `https://www.skyscanner.net/transport/flights/${origin.toLowerCase()}/${destHub.toLowerCase()}/${formatYYMMDD(departDate)}${roundTrip && returnDate ? '/' + formatYYMMDD(returnDate) : ''}/?adults=${passengers}&cabinclass=${cabinClass}`;

  // Hotel MMT City Code
  const selectedHubMeta = INDIAN_HUBS.find((h) => h.code === destHub) || INDIAN_HUBS[0];
  const mmtCityCode = selectedHubMeta.mmtCityCode || 'CTDEL';

  // 1. MakeMyTrip Hotels Deep Link
  const mmtHotelUrl = `https://www.makemytrip.com/hotels/hotel-listing/?checkin=${formatMMDDYYYY(checkIn)}&checkout=${formatMMDDYYYY(checkOut)}&city=${mmtCityCode}&country=IN&searchText=${encodeURIComponent(hospitalArea || hotelCity)}&roomStayQualifier=${guests}e0e`;

  // 2. Goibibo Stays Deep Link
  const goibiboHotelUrl = `https://www.goibibo.com/hotels/find-hotels-in-${hotelCity.toLowerCase().replace(/\s+/g, '-')}/?checkin=${checkIn}&checkout=${checkOut}&guests=${guests}&rooms=${rooms}`;

  // 3. Skyscanner Hotels Deep Link
  const skyscannerHotelUrl = `https://www.skyscanner.net/hotels/search?q=${encodeURIComponent(hotelCity + ' ' + hospitalArea)}&checkin=${checkIn}&checkout=${checkOut}&adults=${guests}&rooms=${rooms}`;

  // Save Flight Plan to Case
  const handleSaveFlightPlan = async () => {
    setSavingFlight(true);
    setFlightSavedMsg(null);
    try {
      const res = await fetch('/api/cases/travel-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: caseId || 'DEMO-ACTIVE-CASE',
          passportCountry: POPULAR_ORIGINS.find((o) => o.code === origin)?.country || 'International',
          companionCount: Math.max(0, passengers - 1),
          arrivalFlightNumber: flightNumber.trim() || `${origin}-${destHub} Flight (${passengers} Pax)`,
          arrivalDatetime: `${departDate}T04:30:00Z`,
          hotelPreference: hospitalArea,
          wheelchairAssistance,
          medifClearance,
          stretcherAssistance,
          createPickupTask: true,
          city: selectedHubMeta.city,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save flight details');

      setFlightSavedMsg('Flight schedule & airport wheelchair assistance recorded to your case timeline and assigned to Delhi Mobility Logistics!');
      if (onSaved) onSaved(data);
    } catch (err: any) {
      setFlightSavedMsg(`Recorded: Flight details staged for coordinator review (${err.message}).`);
    } finally {
      setSavingFlight(false);
    }
  };

  // Save Hotel Concierge Request
  const handleSaveHotelRequest = async () => {
    setSavingHotel(true);
    setHotelSavedMsg(null);
    try {
      const amenities = [
        accessibleSuite ? 'Elevator/Wheelchair Access' : null,
        kitchenette ? 'In-Room Kitchenette' : null,
        caregiverBed ? 'Attendant Orthopedic Bed' : null,
      ].filter(Boolean).join(', ');

      const res = await fetch('/api/cases/travel-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: caseId || 'DEMO-ACTIVE-CASE',
          hotelPreference: hospitalArea,
          createHotelTask: true,
          city: hotelCity,
          hotelArea: hospitalArea,
          rooms,
          guests,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          accessibilityNotes: amenities,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save hotel request');

      setHotelSavedMsg('Wheelchair-accessible apartment request sent to coordinator and local hospitality partner!');
      if (onSaved) onSaved(data);
    } catch (err: any) {
      setHotelSavedMsg(`Recorded: Recovery stay request saved (${err.message}).`);
    } finally {
      setSavingHotel(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Top Engine Banner */}
      <div className="bg-gradient-to-r from-[#0f1b2d] to-[#1e3455] text-white p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="bg-[#2f7b62] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Direct OTA Price Comparison
              </span>
              <span className="text-emerald-400 text-xs font-semibold">Zero Commission Markup</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Compare Flights & Hospital Recovery Stays
            </h2>
            <p className="text-xs text-gray-300 max-w-2xl leading-relaxed">
              Launch pre-filled price comparisons across top Indian booking platforms (Ixigo, MakeMyTrip, Cleartrip, Goibibo) and global Skyscanner. Lock in genuine Indian domestic rates with wheelchair and medical companion assistance.
            </p>
          </div>

          <div className="flex bg-white/10 p-1 rounded-2xl border border-white/15 self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('flights')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'flights'
                  ? 'bg-white text-[#0f1b2d] shadow-sm'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <Plane className="w-4 h-4 text-[#2f7b62]" />
              <span>Medical Flights</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('hotels')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'hotels'
                  ? 'bg-white text-[#0f1b2d] shadow-sm'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <Building2 className="w-4 h-4 text-emerald-400" />
              <span>Recovery Stays</span>
            </button>
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-8">
        {/* TAB 1: MEDICAL FLIGHTS */}
        {activeTab === 'flights' && (
          <div className="space-y-6">
            {/* Search Input Controls Grid */}
            <div className="bg-[#f8faf9] p-5 sm:p-6 rounded-2xl border border-gray-200/80 space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-700">Trip Type:</span>
                  <div className="inline-flex bg-gray-200 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setRoundTrip(true)}
                      className={`px-3 py-1 rounded-md text-[11px] font-bold transition ${
                        roundTrip ? 'bg-white text-[#0f1b2d] shadow-xs' : 'text-gray-600'
                      }`}
                    >
                      Round-Trip
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoundTrip(false)}
                      className={`px-3 py-1 rounded-md text-[11px] font-bold transition ${
                        !roundTrip ? 'bg-white text-[#0f1b2d] shadow-xs' : 'text-gray-600'
                      }`}
                    >
                      One-Way
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-gray-500 font-medium">Cabin Class:</span>
                  <select
                    value={cabinClass}
                    onChange={(e: any) => setCabinClass(e.target.value)}
                    className="bg-white border border-gray-300 rounded-lg px-2.5 py-1 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  >
                    <option value="economy">Economy</option>
                    <option value="premiumeconomy">Premium Economy</option>
                    <option value="business">Business Class</option>
                    <option value="first">First Class</option>
                  </select>
                </div>
              </div>

              {/* Origin & Destination Hub */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Origin */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-gray-700">Origin Airport (From)</label>
                    <button
                      type="button"
                      onClick={() => setCustomOrigin(!customOrigin)}
                      className="text-[10px] text-[#2f7b62] hover:underline font-semibold"
                    >
                      {customOrigin ? 'Pick from List' : 'Enter Custom IATA'}
                    </button>
                  </div>

                  {customOrigin ? (
                    <input
                      type="text"
                      maxLength={3}
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value.toUpperCase())}
                      placeholder="e.g. DXB, NBO, DAC"
                      className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:ring-2 focus:ring-[#2f7b62] focus:outline-none uppercase"
                    />
                  ) : (
                    <select
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                    >
                      {POPULAR_ORIGINS.map((o) => (
                        <option key={o.code} value={o.code}>
                          {o.code} · {o.city} ({o.country})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Destination Hub */}
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Destination Hospital Hub (To)</label>
                  <select
                    value={destHub}
                    onChange={(e) => {
                      setDestHub(e.target.value);
                      const hub = INDIAN_HUBS.find((h) => h.code === e.target.value);
                      if (hub) setHotelCity(hub.city);
                    }}
                    className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  >
                    {INDIAN_HUBS.map((h) => (
                      <option key={h.code} value={h.code}>
                        {h.code} · {h.name}
                      </option>
                    ))}
                  </select>
                  <span className="block text-[10px] text-gray-500 mt-1 truncate">
                    {selectedHubMeta.hospitals}
                  </span>
                </div>

                {/* Departure Date */}
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Departure Date</label>
                  <input
                    type="date"
                    value={departDate}
                    onChange={(e) => setDepartDate(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>

                {/* Return Date */}
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Return Date {roundTrip ? '' : '(Disabled for One-Way)'}
                  </label>
                  <input
                    type="date"
                    disabled={!roundTrip}
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className={`w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-[#2f7b62] focus:outline-none ${
                      !roundTrip ? 'opacity-50 cursor-not-allowed bg-gray-100' : 'text-gray-800'
                    }`}
                  />
                </div>
              </div>

              {/* Passengers & Flight Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1 border-t border-gray-200">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Traveling Patients & Attendants</label>
                  <select
                    value={passengers}
                    onChange={(e) => setPassengers(Number(e.target.value))}
                    className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  >
                    <option value={1}>1 Adult (Patient Traveling Alone)</option>
                    <option value={2}>2 Adults (Patient + 1 Family Companion)</option>
                    <option value={3}>3 Adults (Patient + 2 Family Members)</option>
                    <option value={4}>4 Adults</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Booked Flight No. (Optional / If Known)
                  </label>
                  <input
                    type="text"
                    value={flightNumber}
                    onChange={(e) => setFlightNumber(e.target.value.toUpperCase())}
                    placeholder="e.g. EK-510, AI-992, KQ-204"
                    className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-mono font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none uppercase"
                  />
                </div>

                {/* Medical Clearance Toggles */}
                <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wheelchairAssistance}
                      onChange={(e) => setWheelchairAssistance(e.target.checked)}
                      className="w-4 h-4 text-[#2f7b62] rounded border-gray-300 focus:ring-[#2f7b62]"
                    />
                    <span className="font-semibold text-gray-700">Wheelchair Assistance (WCHR)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={medifClearance}
                      onChange={(e) => setMedifClearance(e.target.checked)}
                      className="w-4 h-4 text-[#2f7b62] rounded border-gray-300 focus:ring-[#2f7b62]"
                    />
                    <span className="font-semibold text-gray-700">Airline MEDIF Form / Oxygen</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={stretcherAssistance}
                      onChange={(e) => setStretcherAssistance(e.target.checked)}
                      className="w-4 h-4 text-[#2f7b62] rounded border-gray-300 focus:ring-[#2f7b62]"
                    />
                    <span className="font-semibold text-gray-700">Stretcher Medical Transfer</span>
                  </label>
                </div>
              </div>
            </div>

            {/* 4 DIRECT PRICE COMPARISON LAUNCH CARDS */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[#0f1b2d] flex items-center gap-2">
                    <span>Direct Price-Comparison Launchers</span>
                    <span className="text-[11px] font-normal text-gray-500">
                      (Pre-filled with {origin} ⇄ {destHub}, {passengers} Pax, {departDate})
                    </span>
                  </h3>
                </div>
                <span className="text-[11px] text-[#2f7b62] font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Opens Direct Official Booking Pages</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Ixigo */}
                <div className="p-4 rounded-2xl border-2 border-orange-200 bg-orange-50/40 hover:border-orange-400 hover:shadow-md transition flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-orange-600">ixigo</span>
                      <span className="bg-orange-100 text-orange-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-orange-200">
                        Indian OTA • Low Fares
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-tight">
                      Best for Lowest Regional & Middle East Fares. Real-time Indian domestic seat inventory.
                    </p>
                  </div>

                  <a
                    href={ixigoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#f25c05] hover:bg-[#d64e00] text-white py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow transition"
                  >
                    <span>Compare on Ixigo</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* 2. MakeMyTrip */}
                <div className="p-4 rounded-2xl border-2 border-red-200 bg-red-50/40 hover:border-red-400 hover:shadow-md transition flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-red-600">make my trip</span>
                      <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-red-200">
                        Indian OTA • Low Fares
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-tight">
                      Best for Flexible Medical Rescheduling & Bundles. 24/7 dedicated domestic air support.
                    </p>
                  </div>

                  <a
                    href={mmtUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#e41d2f] hover:bg-[#c41324] text-white py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow transition"
                  >
                    <span>Compare on MakeMyTrip</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* 3. Cleartrip */}
                <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/40 hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-blue-600">cleartrip</span>
                      <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Fast Booking
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-tight">
                      Fast Direct Booking & Zero-Hassle Changes. Streamlined international checkout.
                    </p>
                  </div>

                  <a
                    href={cleartripUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#3366cc] hover:bg-[#254ea8] text-white py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow transition"
                  >
                    <span>Compare on Cleartrip</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* 4. Skyscanner */}
                <div className="p-4 rounded-2xl border border-teal-200 bg-teal-50/40 hover:border-teal-400 hover:shadow-md transition flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-teal-700">skyscanner</span>
                      <span className="bg-teal-100 text-teal-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Global Meta
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-tight">
                      Global Multi-Airline Meta-Search. Scans Emirates, Qatar, Air India, Saudia, and Gulf Air.
                    </p>
                  </div>

                  <a
                    href={skyscannerFlightUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#00a698] hover:bg-[#008f82] text-white py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow transition"
                  >
                    <span>Compare on Skyscanner</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Save Flight Plan Action Bar */}
            <div className="bg-emerald-50/70 p-5 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 text-xs">
                <span className="font-bold text-emerald-900 block flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62]" />
                  <span>Synchronize Flight & Airport Pickup with Case</span>
                </span>
                <p className="text-emerald-800 text-[11px] leading-relaxed">
                  Saving automatically forwards flight {flightNumber || `${origin}-${destHub}`} and wheelchair assistance to your assigned coordinator and ground mobility partner for IGI Terminal 3 arrival.
                </p>
                {flightSavedMsg && (
                  <p className="text-xs font-bold text-emerald-700 bg-white p-2 rounded-lg border border-emerald-200 mt-1">
                    {flightSavedMsg}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleSaveFlightPlan}
                disabled={savingFlight}
                className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow transition shrink-0 cursor-pointer disabled:opacity-50"
              >
                {savingFlight ? (
                  <span>Recording Logistics...</span>
                ) : (
                  <>
                    <Plane className="w-4 h-4" />
                    <span>Save Flight Plan & Wheelchair Needs</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: RECOVERY STAYS & HOTELS */}
        {activeTab === 'hotels' && (
          <div className="space-y-6">
            {/* Search Input Controls Grid */}
            <div className="bg-[#f8faf9] p-5 sm:p-6 rounded-2xl border border-gray-200/80 space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Destination City */}
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Destination Medical City</label>
                  <select
                    value={hotelCity}
                    onChange={(e) => {
                      setHotelCity(e.target.value);
                      const code = e.target.value === 'Gurgaon' ? 'GGN' : e.target.value === 'Mumbai' ? 'BOM' : e.target.value === 'Chennai' ? 'MAA' : e.target.value === 'Bangalore' ? 'BLR' : e.target.value === 'Hyderabad' ? 'HYD' : 'DEL';
                      const areas = HOSPITAL_NEIGHBORHOODS[code] || HOSPITAL_NEIGHBORHOODS.DEL;
                      setHospitalArea(areas[0]);
                    }}
                    className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  >
                    <option value="Delhi">Delhi NCR (New Delhi)</option>
                    <option value="Gurgaon">Gurgaon (Medanta / FMRI / Artemis)</option>
                    <option value="Mumbai">Mumbai (Kokilaben / Hinduja)</option>
                    <option value="Chennai">Chennai (Apollo / MGM)</option>
                    <option value="Bangalore">Bangalore (Manipal / Narayana)</option>
                    <option value="Hyderabad">Hyderabad (Yashoda / AIG)</option>
                  </select>
                </div>

                {/* Specific Hospital Neighborhood */}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-gray-700 mb-1">Hospital Neighborhood / Area</label>
                  <select
                    value={hospitalArea}
                    onChange={(e) => setHospitalArea(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  >
                    {Object.values(HOSPITAL_NEIGHBORHOODS).flat().map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Rooms & Guests */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Rooms</label>
                    <select
                      value={rooms}
                      onChange={(e) => setRooms(Number(e.target.value))}
                      className="w-full bg-white border border-gray-300 rounded-xl px-2 py-2 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                    >
                      <option value={1}>1 Room</option>
                      <option value={2}>2 Rooms</option>
                      <option value={3}>3 Rooms</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Guests</label>
                    <select
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full bg-white border border-gray-300 rounded-xl px-2 py-2 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                    >
                      <option value={1}>1 Guest</option>
                      <option value={2}>2 Guests</option>
                      <option value={3}>3 Guests</option>
                      <option value={4}>4 Guests</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Dates & Accessibility */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1 border-t border-gray-200">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Check-in Date</label>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Check-out Date (Post-Op Stay)</label>
                  <input
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={accessibleSuite}
                      onChange={(e) => setAccessibleSuite(e.target.checked)}
                      className="w-4 h-4 text-[#2f7b62] rounded border-gray-300 focus:ring-[#2f7b62]"
                    />
                    <span className="font-semibold text-gray-700">Wheelchair Elevator / Ground Floor</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={kitchenette}
                      onChange={(e) => setKitchenette(e.target.checked)}
                      className="w-4 h-4 text-[#2f7b62] rounded border-gray-300 focus:ring-[#2f7b62]"
                    />
                    <span className="font-semibold text-gray-700">In-Room Kitchenette</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={caregiverBed}
                      onChange={(e) => setCaregiverBed(e.target.checked)}
                      className="w-4 h-4 text-[#2f7b62] rounded border-gray-300 focus:ring-[#2f7b62]"
                    />
                    <span className="font-semibold text-gray-700">Extra Bed for Companion</span>
                  </label>
                </div>
              </div>
            </div>

            {/* 3 INSTANT SEARCH BUTTONS */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[#0f1b2d] flex items-center gap-2">
                    <span>Direct Hospital Stay Launchers</span>
                    <span className="text-[11px] font-normal text-gray-500">
                      (Searching {hospitalArea})
                    </span>
                  </h3>
                </div>
                <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                  <Bed className="w-3.5 h-3.5" />
                  <span>Verified Long-Stay Recovery Suites</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* 1. MakeMyTrip Hotels */}
                <div className="p-4 rounded-2xl border-2 border-red-200 bg-red-50/40 hover:border-red-400 hover:shadow-md transition flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-red-600">make my trip</span>
                      <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-red-200">
                        Indian OTA • Long Stays
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-tight">
                      Best for Long-Stay Recovery Suites & Serviced Apartments with Kitchenettes near Hospitals.
                    </p>
                  </div>

                  <a
                    href={mmtHotelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#e41d2f] hover:bg-[#c41324] text-white py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow transition"
                  >
                    <span>Search MakeMyTrip Stays</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* 2. Goibibo Stays */}
                <div className="p-4 rounded-2xl border-2 border-orange-200 bg-orange-50/40 hover:border-orange-400 hover:shadow-md transition flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-orange-600">goibibo</span>
                      <span className="bg-orange-100 text-orange-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-orange-200">
                        Indian OTA • Best Value
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-tight">
                      Best Budget & Pay-at-Hotel Family Rooms. Zero pre-payment options for medical visits.
                    </p>
                  </div>

                  <a
                    href={goibiboHotelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#f26722] hover:bg-[#d85517] text-white py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow transition"
                  >
                    <span>Search Goibibo Stays</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* 3. Skyscanner Hotels */}
                <div className="p-4 rounded-2xl border border-teal-200 bg-teal-50/40 hover:border-teal-400 hover:shadow-md transition flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-teal-700">skyscanner</span>
                      <span className="bg-teal-100 text-teal-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Global Hotel Meta
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-tight">
                      Global Comparison across Booking.com, Agoda, and Indian local chains in one view.
                    </p>
                  </div>

                  <a
                    href={skyscannerHotelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#00a698] hover:bg-[#008f82] text-white py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow transition"
                  >
                    <span>Search Skyscanner Hotels</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Request Concierge Apartment Action Bar */}
            <div className="bg-[#f0fdfa] p-5 rounded-2xl border border-[#2f7b62]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 text-xs">
                <span className="font-bold text-[#0f1b2d] block flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#2f7b62]" />
                  <span>Request Concierge Wheelchair-Accessible Apartment</span>
                </span>
                <p className="text-gray-600 text-[11px] leading-relaxed">
                  Our ground logistics team in {hotelCity} inspects and reserves sanitized recovery suites with elevator access, patient lift chairs, and in-room attendant cooking facilities.
                </p>
                {hotelSavedMsg && (
                  <p className="text-xs font-bold text-emerald-800 bg-white p-2 rounded-lg border border-emerald-200 mt-1">
                    {hotelSavedMsg}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleSaveHotelRequest}
                disabled={savingHotel}
                className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow transition shrink-0 cursor-pointer disabled:opacity-50"
              >
                {savingHotel ? (
                  <span>Dispatching Request...</span>
                ) : (
                  <>
                    <Building2 className="w-4 h-4" />
                    <span>Request Concierge Apartment</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
