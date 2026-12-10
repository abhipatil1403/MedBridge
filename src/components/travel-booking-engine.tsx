"use client";
import { ActionArrow, ActionLabel } from "@/components/action-arrow";

import { useState, useId } from "react";
import { ServiceBrand } from "./service-brand";
import Link from "@/components/workspace-link";
import {
  Plane,
  Building2,
  Calendar,
  Users,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  HeartPulse,
  Plus as Sparkles,
  Bed,
  Accessibility,
  ArrowRight,
  Info,
  Clock,
  MapPin,
  Check,
  PhoneCall,
  Search,
} from "@/components/ui-icons";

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
  { code: "DXB", city: "Dubai", country: "United Arab Emirates" },
  { code: "NBO", city: "Nairobi", country: "Kenya" },
  { code: "DAC", city: "Dhaka", country: "Bangladesh" },
  { code: "LHR", city: "London Heathrow", country: "United Kingdom" },
  { code: "JFK", city: "New York JFK", country: "United States" },
  { code: "RUH", city: "Riyadh", country: "Saudi Arabia" },
  { code: "KWI", city: "Kuwait City", country: "Kuwait" },
  { code: "DOH", city: "Doha", country: "Qatar" },
  { code: "MCT", city: "Muscat", country: "Oman" },
  { code: "KBL", city: "Kabul", country: "Afghanistan" },
  { code: "TAS", city: "Tashkent", country: "Uzbekistan" },
  { code: "LOS", city: "Lagos", country: "Nigeria" },
  { code: "EBB", city: "Entebbe / Kampala", country: "Uganda" },
  { code: "BAH", city: "Manama", country: "Bahrain" },
];

// Major Indian Hospital Hubs
const INDIAN_HUBS = [
  {
    code: "DEL",
    name: "Delhi NCR (IGI Airport)",
    city: "Delhi",
    hospitals: "BLK-Max, Medanta, Apollo, Fortis",
    mmtCityCode: "CTDEL",
  },
  {
    code: "BOM",
    name: "Mumbai (CSMIA Airport)",
    city: "Mumbai",
    hospitals: "Kokilaben, Hinduja, Lilavati, Tata Memorial",
    mmtCityCode: "CTBOM",
  },
  {
    code: "MAA",
    name: "Chennai (MAA Airport)",
    city: "Chennai",
    hospitals: "Apollo Greams Road, MGM Healthcare, MIOT",
    mmtCityCode: "CTMAA",
  },
  {
    code: "BLR",
    name: "Bangalore (Kempegowda)",
    city: "Bangalore",
    hospitals: "Manipal Hospital, Narayana Health, Aster CMI",
    mmtCityCode: "CTBLR",
  },
  {
    code: "HYD",
    name: "Hyderabad (RGIA Airport)",
    city: "Hyderabad",
    hospitals: "Yashoda Hospitals, Apollo Jubilee Hills, AIG",
    mmtCityCode: "CTHYD",
  },
];

const HOSPITAL_NEIGHBORHOODS: Record<string, string[]> = {
  DEL: [
    "Near BLK-Max Super Speciality Hospital, Pusa Road, New Delhi",
    "Near Indraprastha Apollo Hospitals, Sarita Vihar, New Delhi",
    "Near Max Super Speciality Hospital, Saket, New Delhi",
    "Near Fortis Escorts Heart Institute, Okhla, New Delhi",
  ],
  GGN: [
    "Near Medanta - The Medicity, Sector 38, Gurgaon",
    "Near Fortis Memorial Research Institute (FMRI), Sector 44, Gurgaon",
    "Near Artemis Hospital, Sector 51, Gurgaon",
  ],
  BOM: [
    "Near Kokilaben Dhirubhai Ambani Hospital, Andheri West, Mumbai",
    "Near P.D. Hinduja Hospital, Mahim, Mumbai",
    "Near Lilavati Hospital, Bandra West, Mumbai",
    "Near Fortis Hospital, Mulund, Mumbai",
  ],
  MAA: [
    "Near Apollo Hospitals, Greams Road, Thousand Lights, Chennai",
    "Near MGM Healthcare, Nelson Manickam Road, Chennai",
    "Near MIOT International, Manapakkam, Chennai",
    "Near Gleneagles Global Health City, Perumbakkam, Chennai",
  ],
  BLR: [
    "Near Manipal Hospital, HAL Old Airport Road, Bangalore",
    "Near Narayana Health City, Bommasandra, Bangalore",
    "Near Aster CMI Hospital, Hebbal, Bangalore",
    "Near Fortis Hospital, Bannerghatta Road, Bangalore",
  ],
  HYD: [
    "Near Yashoda Hospitals, Somajiguda, Hyderabad",
    "Near Apollo Hospitals, Jubilee Hills, Hyderabad",
    "Near AIG Hospitals, Gachibowli, Hyderabad",
  ],
};

// Date Format Helpers (Avoid Timezone Skew)
function parseDateParts(dateStr: string) {
  if (!dateStr) return { y: "2026", m: "12", d: "01", yy: "26" };
  const [y, m, d] = dateStr.split("-");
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
  initialOrigin = "DXB",
  initialDestHub = "DEL",
  initialCity = "Delhi",
  initialHospitalArea = "Near BLK-Max Super Speciality Hospital, Pusa Road, New Delhi",
  initialDepartureDate,
  initialReturnDate,
  initialPassengers = 2,
  initialFlightNo = "",
  onSaved,
}: TravelBookingEngineProps) {
  const [activeTab, setActiveTab] = useState<"flights" | "hotels">("flights");

  // Flight Search State
  const [origin, setOrigin] = useState(initialOrigin);
  const [customOrigin, setCustomOrigin] = useState(false);
  const [destHub, setDestHub] = useState(initialDestHub);
  const [roundTrip, setRoundTrip] = useState(true);

  // Set default dates ~10 days and ~24 days in the future
  const today = new Date();
  const defaultDepart = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const defaultReturn = new Date(today.getTime() + 24 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const [departDate, setDepartDate] = useState(
    initialDepartureDate || defaultDepart,
  );
  const [returnDate, setReturnDate] = useState(
    initialReturnDate || defaultReturn,
  );
  const [passengers, setPassengers] = useState(initialPassengers);
  const [cabinClass, setCabinClass] = useState<
    "economy" | "premiumeconomy" | "business" | "first"
  >("economy");
  const [flightNumber, setFlightNumber] = useState(initialFlightNo);
  const [arrivalDatetime, setArrivalDatetime] = useState("");

  // Flight Medical Assistance Flags
  const [wheelchairAssistance, setWheelchairAssistance] = useState(true);
  const [medifClearance, setMedifClearance] = useState(false);
  const [stretcherAssistance, setStretcherAssistance] = useState(false);

  // Hotel Search State
  const [hotelCity, setHotelCity] = useState(initialCity || "Delhi");
  const [hospitalArea, setHospitalArea] = useState(
    initialHospitalArea ||
      "Near BLK-Max Super Speciality Hospital, Pusa Road, New Delhi",
  );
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
      case "business":
        return "b";
      case "premiumeconomy":
        return "p";
      case "first":
        return "f";
      default:
        return "e";
    }
  };

  const getMmtCabin = () => {
    switch (cabinClass) {
      case "business":
        return "B";
      case "premiumeconomy":
        return "PE";
      case "first":
        return "F";
      default:
        return "E";
    }
  };

  const getCleartripCabin = () => {
    switch (cabinClass) {
      case "business":
        return "Business";
      case "premiumeconomy":
        return "Premium Economy";
      case "first":
        return "First";
      default:
        return "Economy";
    }
  };

  // 1. Ixigo Deep Link
  const ixigoUrl = `https://www.ixigo.com/search/result/flight?from=${origin}&to=${destHub}&date=${formatDDMMYYYY(departDate)}${roundTrip && returnDate ? "&returnDate=" + formatDDMMYYYY(returnDate) : ""}&adults=${passengers}&children=0&infants=0&class=${getIxigoCabin()}&source=Search%20Form`;

  // 2. MakeMyTrip Deep Link
  const mmtUrl = `https://www.makemytrip.com/flight/search?itinerary=${origin}-${destHub}-${formatDDMMYYYYSlash(departDate)}${roundTrip && returnDate ? "_" + destHub + "-" + origin + "-" + formatDDMMYYYYSlash(returnDate) : ""}&tripType=${roundTrip ? "R" : "O"}&paxType=A-${passengers}_C-0_I-0&intl=true&cabinClass=${getMmtCabin()}`;

  // 3. Cleartrip Deep Link
  const cleartripUrl = `https://www.cleartrip.com/flights/results?origin=${origin}&destination=${destHub}&depart_date=${formatDDMMYYYYSlash(departDate)}${roundTrip && returnDate ? "&return_date=" + formatDDMMYYYYSlash(returnDate) : ""}&adults=${passengers}&childs=0&infants=0&class=${getCleartripCabin()}&intl=y`;

  // 4. Skyscanner Flights Deep Link
  const skyscannerFlightUrl = `https://www.skyscanner.net/transport/flights/${origin.toLowerCase()}/${destHub.toLowerCase()}/${formatYYMMDD(departDate)}${roundTrip && returnDate ? "/" + formatYYMMDD(returnDate) : ""}/?adults=${passengers}&cabinclass=${cabinClass}`;

  // Hotel MMT City Code
  const selectedHubMeta =
    INDIAN_HUBS.find((h) => h.code === destHub) || INDIAN_HUBS[0];
  const mmtCityCode = selectedHubMeta.mmtCityCode || "CTDEL";

  // 1. MakeMyTrip Hotels Deep Link
  const mmtHotelUrl = `https://www.makemytrip.com/hotels/hotel-listing/?checkin=${formatMMDDYYYY(checkIn)}&checkout=${formatMMDDYYYY(checkOut)}&city=${mmtCityCode}&country=IN&searchText=${encodeURIComponent(hospitalArea || hotelCity)}&roomStayQualifier=${guests}e0e`;

  // 2. Goibibo Stays Deep Link
  const goibiboHotelUrl = `https://www.goibibo.com/hotels/find-hotels-in-${hotelCity.toLowerCase().replace(/\s+/g, "-")}/?checkin=${checkIn}&checkout=${checkOut}&guests=${guests}&rooms=${rooms}`;

  // 3. Skyscanner Hotels Deep Link
  const skyscannerHotelUrl = `https://www.skyscanner.net/hotels/search?q=${encodeURIComponent(hotelCity + " " + hospitalArea)}&checkin=${checkIn}&checkout=${checkOut}&adults=${guests}&rooms=${rooms}`;

  // Save Flight Plan to Case
  const handleSaveFlightPlan = async () => {
    if (!caseId) {
      setFlightSavedMsg("Open your case tracker to save travel details.");
      return;
    }
    setSavingFlight(true);
    setFlightSavedMsg(null);
    try {
      const res = await fetch("/api/cases/travel-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId,
          passportCountry:
            POPULAR_ORIGINS.find((o) => o.code === origin)?.country ||
            "International",
          companionCount: Math.max(0, passengers - 1),
          arrivalFlightNumber:
            flightNumber.trim() ||
            `${origin}-${destHub} Flight (${passengers} Pax)`,
          arrivalDatetime: arrivalDatetime
            ? new Date(arrivalDatetime).toISOString()
            : undefined,
          hotelPreference: hospitalArea,
          wheelchairAssistance,
          medifClearance,
          stretcherAssistance,
          createPickupTask: true,
          city: selectedHubMeta.city,
        }),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to save flight details");

      setFlightSavedMsg("Flight details saved to your case.");
      if (onSaved) onSaved(data);
    } catch (err: any) {
      setFlightSavedMsg("Not saved: " + err.message);
    } finally {
      setSavingFlight(false);
    }
  };

  // Save Hotel Concierge Request
  const handleSaveHotelRequest = async () => {
    if (!caseId) {
      setHotelSavedMsg("Open your case tracker to save a stay request.");
      return;
    }
    setSavingHotel(true);
    setHotelSavedMsg(null);
    try {
      const amenities = [
        accessibleSuite ? "Elevator/Wheelchair Access" : null,
        kitchenette ? "In-Room Kitchenette" : null,
        caregiverBed ? "Attendant Orthopedic Bed" : null,
      ]
        .filter(Boolean)
        .join(", ");

      const res = await fetch("/api/cases/travel-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId,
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
      if (!res.ok)
        throw new Error(data.error || "Failed to save hotel request");

      setHotelSavedMsg("Stay request saved to your case.");
      if (onSaved) onSaved(data);
    } catch (err: any) {
      setHotelSavedMsg("Not saved: " + err.message);
    } finally {
      setSavingHotel(false);
    }
  };

  return (
    <div className="space-y-8">
      <div
        role="tablist"
        aria-label="Travel search"
        className="flex gap-8 border-b border-slate-200/80"
      >
        {["flights", "hotels"].map((tab) => (
          <button
            key={tab}
            role="tab"
            aria-selected={activeTab === tab}
            aria-controls={"travel-" + tab}
            id={"travel-tab-" + tab}
            className={
              "border-b pb-4 text-base " +
              (activeTab === tab
                ? "border-[#0B5C4C] text-[#0B5C4C]"
                : "border-transparent text-slate-500")
            }
            onClick={() => setActiveTab(tab as "flights" | "hotels")}
          >
            {tab === "flights" ? "Flights" : "Stays"}
          </button>
        ))}
      </div>
      <section
        role="tabpanel"
        id={"travel-" + activeTab}
        aria-labelledby={"travel-tab-" + activeTab}
        className="space-y-8"
      >
        {activeTab === "flights" ? (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-sm">
                From
                <select
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  className="editorial-field mt-2"
                >
                  {POPULAR_ORIGINS.map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.city} ({o.code})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                To
                <select
                  value={destHub}
                  onChange={(e) => {
                    setDestHub(e.target.value);
                    const hub = INDIAN_HUBS.find(
                      (h) => h.code === e.target.value,
                    );
                    if (hub) {
                      setHotelCity(hub.city);
                      setHospitalArea(
                        HOSPITAL_NEIGHBORHOODS[hub.code]?.[0] || hub.city,
                      );
                    }
                  }}
                  className="editorial-field mt-2"
                >
                  {INDIAN_HUBS.map((h) => (
                    <option key={h.code} value={h.code}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                Departure
                <input
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={departDate}
                  onChange={(e) => {
                    setDepartDate(e.target.value);
                    if (returnDate < e.target.value)
                      setReturnDate(e.target.value);
                  }}
                  className="editorial-field mt-2"
                />
              </label>
              <label className="text-sm">
                Return
                <input
                  type="date"
                  disabled={!roundTrip}
                  min={departDate}
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="editorial-field mt-2"
                />
              </label>
              <label className="text-sm">
                Passengers
                <input
                  type="number"
                  min={1}
                  max={9}
                  value={passengers}
                  onChange={(e) =>
                    setPassengers(
                      Math.min(9, Math.max(1, Number(e.target.value))),
                    )
                  }
                  className="editorial-field mt-2"
                />
              </label>
              <label className="text-sm">
                Cabin
                <select
                  value={cabinClass}
                  onChange={(e) =>
                    setCabinClass(e.target.value as typeof cabinClass)
                  }
                  className="editorial-field mt-2"
                >
                  {["economy", "premiumeconomy", "business", "first"].map(
                    (c) => (
                      <option key={c}>{c}</option>
                    ),
                  )}
                </select>
              </label>
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={roundTrip}
                  onChange={(e) => setRoundTrip(e.target.checked)}
                />
                Return flight
              </label>
            </div>
            <div className="grid gap-x-8 sm:grid-cols-2">
              {[
                ["Skyscanner", skyscannerFlightUrl],
                ["Ixigo", ixigoUrl],
                ["MakeMyTrip", mmtUrl],
                ["Cleartrip", cleartripUrl],
              ].map(([label, url]) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between border-t border-slate-200/80 py-6"
                >
                  <ServiceBrand name={label} />
                  <span className="text-sm text-[#0B5C4C]">
                    Search flights <ActionArrow external />
                  </span>
                </a>
              ))}
            </div>
            {caseId && (
              <div className="space-y-5 border-t border-slate-200/80 pt-6">
                <h3 className="text-lg font-medium">
                  Already booked? Share your arrival.
                </h3>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="text-sm">
                    Flight number
                    <input
                      value={flightNumber}
                      onChange={(e) => setFlightNumber(e.target.value)}
                      className="editorial-field mt-2"
                    />
                  </label>
                  <label className="text-sm">
                    Arrival date & time (your device timezone)
                    <input
                      type="datetime-local"
                      value={arrivalDatetime}
                      onChange={(e) => setArrivalDatetime(e.target.value)}
                      className="editorial-field mt-2"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-5 text-sm">
                  {[
                    {
                      label: "Wheelchair assistance",
                      value: wheelchairAssistance,
                      set: setWheelchairAssistance,
                    },
                    {
                      label: "MEDIF support",
                      value: medifClearance,
                      set: setMedifClearance,
                    },
                    {
                      label: "Stretcher support",
                      value: stretcherAssistance,
                      set: setStretcherAssistance,
                    },
                  ].map((f) => (
                    <label key={f.label} className="flex gap-2">
                      <input
                        type="checkbox"
                        checked={f.value}
                        onChange={(e) => f.set(e.target.checked)}
                      />
                      {f.label}
                    </label>
                  ))}
                </div>
                <button
                  disabled={
                    savingFlight || !flightNumber.trim() || !arrivalDatetime
                  }
                  onClick={handleSaveFlightPlan}
                  className="editorial-button"
                >
                  <ActionLabel>{savingFlight ? "Saving…" : "Save to my case →"}</ActionLabel>
                </button>
                {flightSavedMsg && (
                  <p role="status" className="text-sm text-slate-500">
                    {flightSavedMsg}
                  </p>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-sm">
                Hospital city
                <select
                  value={destHub}
                  onChange={(e) => {
                    setDestHub(e.target.value);
                    const h = INDIAN_HUBS.find(
                      (h) => h.code === e.target.value,
                    );
                    setHotelCity(h?.city || "Delhi");
                    setHospitalArea(
                      HOSPITAL_NEIGHBORHOODS[e.target.value]?.[0] || "",
                    );
                  }}
                  className="editorial-field mt-2"
                >
                  {INDIAN_HUBS.map((h) => (
                    <option key={h.code} value={h.code}>
                      {h.city}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                Hospital area
                <input
                  value={hospitalArea}
                  onChange={(e) => setHospitalArea(e.target.value)}
                  className="editorial-field mt-2"
                />
              </label>
              <label className="text-sm">
                Check in
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => {
                    setCheckIn(e.target.value);
                    if (checkOut < e.target.value) setCheckOut(e.target.value);
                  }}
                  className="editorial-field mt-2"
                />
              </label>
              <label className="text-sm">
                Check out
                <input
                  type="date"
                  min={checkIn}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="editorial-field mt-2"
                />
              </label>
              <label className="text-sm">
                Guests
                <input
                  type="number"
                  min={1}
                  max={9}
                  value={guests}
                  onChange={(e) =>
                    setGuests(Math.min(9, Math.max(1, Number(e.target.value))))
                  }
                  className="editorial-field mt-2"
                />
              </label>
              <label className="text-sm">
                Rooms
                <input
                  type="number"
                  min={1}
                  max={9}
                  value={rooms}
                  onChange={(e) =>
                    setRooms(Math.min(9, Math.max(1, Number(e.target.value))))
                  }
                  className="editorial-field mt-2"
                />
              </label>
            </div>
            <div className="grid gap-x-8 sm:grid-cols-3">
              {[
                ["MakeMyTrip", mmtHotelUrl],
                ["Goibibo", goibiboHotelUrl],
                ["Skyscanner", skyscannerHotelUrl],
              ].map(([label, url]) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-4 border-t border-slate-200/80 py-6"
                >
                  <ServiceBrand name={label} />
                  <span className="text-sm text-[#0B5C4C]">Find stays <ActionArrow external /></span>
                </a>
              ))}
            </div>
            {caseId && (
              <div className="space-y-5 border-t border-slate-200/80 pt-6">
                <div className="flex flex-wrap gap-5 text-sm">
                  {[
                    {
                      label: "Wheelchair access",
                      value: accessibleSuite,
                      set: setAccessibleSuite,
                    },
                    {
                      label: "Kitchenette",
                      value: kitchenette,
                      set: setKitchenette,
                    },
                    {
                      label: "Caregiver bed",
                      value: caregiverBed,
                      set: setCaregiverBed,
                    },
                  ].map((f) => (
                    <label key={f.label} className="flex gap-2">
                      <input
                        type="checkbox"
                        checked={f.value}
                        onChange={(e) => f.set(e.target.checked)}
                      />
                      {f.label}
                    </label>
                  ))}
                </div>
                <button
                  disabled={savingHotel}
                  onClick={handleSaveHotelRequest}
                  className="editorial-button"
                >
                  <ActionLabel>{savingHotel ? "Saving…" : "Request a stay through my case →"}</ActionLabel>
                </button>
                {hotelSavedMsg && (
                  <p role="status" className="text-sm text-slate-500">
                    {hotelSavedMsg}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </section>
      <p className="border-t border-slate-200/80 pt-5 text-xs leading-relaxed text-slate-500">
        You’ll continue on the booking provider’s website. Availability,
        pricing, accessibility and cancellation terms are confirmed by the
        provider. Medical assistance must be arranged with the airline.
      </p>
    </div>
  );
}
