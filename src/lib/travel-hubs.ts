// Popular origin airports for international medical travelers arriving in India
export const POPULAR_ORIGINS = [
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
export const INDIAN_HUBS = [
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
  { code: "PNQ", name: "Pune (PNQ)", city: "Pune", hospitals: "", mmtCityCode: "CTPNQ" },
];

export const ORIGINS = [...POPULAR_ORIGINS, ...INDIAN_HUBS.map(({city,code}) => ({city,code,country:"India"}))];
