export interface CityData {
  slug: string;
  name: string;
  shortName: string;
  dbCityFilter: string;
  heroImage: string;
  tagline: string;
  airport: string;
  airportCode: string;
  airportDistance: string;
  frroSupport: string;
  averageHotelCostUsd: number;
  languagesSupported: string[];
  overview: string;
  keyStrengths: string[];
  hospitalCount: string;
  specialistCount: string;
}

export const CITIES_DATA: Record<string, CityData> = {
  'delhi-ncr': {
    slug: 'delhi-ncr',
    name: 'Delhi NCR (National Capital Region)',
    shortName: 'Delhi NCR',
    dbCityFilter: 'Delhi',
    heroImage: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&q=80&w=1200',
    tagline: 'Northern India’s Premier Quaternary Healthcare Capital',
    airport: 'Indira Gandhi International Airport',
    airportCode: 'DEL',
    airportDistance: '12–25 km (20–40 mins via express highway)',
    frroSupport: 'Central FRRO headquarters with dedicated hospital-assisted e-Med visa extension counters in all JCI institutes.',
    averageHotelCostUsd: 45,
    languagesSupported: ['English', 'Arabic', 'Russian', 'French', 'Bengali', 'Uzbek', 'Hindi'],
    overview:
      'Delhi NCR is India’s foremost medical tourism destination, housing the highest concentration of globally accredited quaternary care institutes including Apollo, Max Healthcare, Fortis, and BLK-Max. With nonstop flights connecting Dubai, Riyadh, Nairobi, London, and Tashkent, patients benefit from state-of-the-art modular surgical suites, Da Vinci robotic surgery, and dedicated international patient concierges.',
    keyStrengths: ['Complex Adult & Pediatric Cardiac Surgery', 'Living Donor Liver & Kidney Transplants', 'Bone Marrow Transplants', 'Robotic Oncology'],
    hospitalCount: '42 Accredited Centers',
    specialistCount: '120+ Board-Certified Chiefs',
  },
  delhi: {
    slug: 'delhi',
    name: 'Delhi NCR (National Capital Region)',
    shortName: 'Delhi',
    dbCityFilter: 'Delhi',
    heroImage: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&q=80&w=1200',
    tagline: 'Northern India’s Premier Quaternary Healthcare Capital',
    airport: 'Indira Gandhi International Airport',
    airportCode: 'DEL',
    airportDistance: '12–25 km (20–40 mins via express highway)',
    frroSupport: 'Central FRRO headquarters with dedicated hospital-assisted e-Med visa extension counters in all JCI institutes.',
    averageHotelCostUsd: 45,
    languagesSupported: ['English', 'Arabic', 'Russian', 'French', 'Bengali', 'Uzbek', 'Hindi'],
    overview:
      'Delhi NCR is India’s foremost medical tourism destination, housing the highest concentration of globally accredited quaternary care institutes including Apollo, Max Healthcare, Fortis, and BLK-Max. With nonstop flights connecting Dubai, Riyadh, Nairobi, London, and Tashkent, patients benefit from state-of-the-art modular surgical suites, Da Vinci robotic surgery, and dedicated international patient concierges.',
    keyStrengths: ['Complex Adult & Pediatric Cardiac Surgery', 'Living Donor Liver & Kidney Transplants', 'Bone Marrow Transplants', 'Robotic Oncology'],
    hospitalCount: '42 Accredited Centers',
    specialistCount: '120+ Board-Certified Chiefs',
  },
  gurgaon: {
    slug: 'gurgaon',
    name: 'Gurgaon (Gurugram, Millennium City)',
    shortName: 'Gurgaon',
    dbCityFilter: 'Gurgaon',
    heroImage: 'https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?auto=format&fit=crop&q=80&w=1200',
    tagline: 'Modern Medical Hub Adjacent to New Delhi International Airport',
    airport: 'Indira Gandhi International Airport (DEL)',
    airportCode: 'DEL',
    airportDistance: '15–20 km (18 mins via NH-48 Express)',
    frroSupport: 'Direct in-hospital FRRO liaison desk with 24-hour e-visa registration.',
    averageHotelCostUsd: 55,
    languagesSupported: ['English', 'Arabic', 'Russian', 'French', 'Japanese', 'Hindi'],
    overview:
      'Gurgaon is an ultra-modern corporate and medical hub featuring multi-speciality medical cities like Medanta - The Medicity, Fortis Memorial Research Institute (FMRI), and Artemis Hospital. Renowned for its sprawling campus-style healthcare environments, private international guest suites, and five-star recovery apartments.',
    keyStrengths: ['Robotic Joint Replacement', 'CyberKnife & Proton Radiotherapy', 'Neuro-Interventions', 'Minimally Invasive Spine Surgery'],
    hospitalCount: '18 Accredited Centers',
    specialistCount: '90+ Senior Faculty',
  },
  mumbai: {
    slug: 'mumbai',
    name: 'Mumbai (Financial & Clinical Excellence Hub)',
    shortName: 'Mumbai',
    dbCityFilter: 'Mumbai',
    heroImage: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&q=80&w=1200',
    tagline: 'Western India’s Benchmark for Surgical Precision & Cancer Care',
    airport: 'Chhatrapati Shivaji Maharaj International Airport',
    airportCode: 'BOM',
    airportDistance: '8–16 km (20–35 mins)',
    frroSupport: 'Dedicated Mumbai FRRO desk with on-campus medical visa documentation.',
    averageHotelCostUsd: 65,
    languagesSupported: ['English', 'Arabic', 'French', 'Gujarati', 'Marathi', 'Hindi'],
    overview:
      'Mumbai is renowned for pioneering clinical research, world-class surgical oncology, and tertiary pediatric cardiology. Landmark institutions such as Kokilaben Dhirubhai Ambani Hospital, P.D. Hinduja Hospital, and Global Hospitals deliver world-standard clinical protocols with prominent oceanfront and urban recovery facilities.',
    keyStrengths: ['Surgical & Medical Oncology', 'Comprehensive Bone Marrow Transplants', 'Pediatric Cardiothoracic Surgery', 'Cosmetic & Reconstructive Surgery'],
    hospitalCount: '24 Accredited Centers',
    specialistCount: '110+ Renowned Specialists',
  },
  chennai: {
    slug: 'chennai',
    name: 'Chennai (The Healthcare Capital of India)',
    shortName: 'Chennai',
    dbCityFilter: 'Chennai',
    heroImage: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&q=80&w=1200',
    tagline: 'Pioneering Heart Surgeries, Organ Transplants & Highest Patient Inflow',
    airport: 'Chennai International Airport',
    airportCode: 'MAA',
    airportDistance: '10–15 km (20–30 mins)',
    frroSupport: 'Bureau of Immigration & FRRO fast-track counters for international medical arrivals.',
    averageHotelCostUsd: 38,
    languagesSupported: ['English', 'Arabic', 'Bengali', 'Tamil', 'Hindi', 'Sinhalese'],
    overview:
      'Chennai is celebrated globally as the birthplace of modern Indian private healthcare, treating over 40% of international medical travelers in India. Apollo Main Hospital, MGM Healthcare, and MIOT International boast world records in off-pump CABG, pediatric heart transplants, and bilateral hip resurfacing.',
    keyStrengths: ['Complex Heart & Lung Transplants', 'End-Stage Organ Failure Management', 'Orthopedics & Joint Resurfacing', 'Radiation Oncology'],
    hospitalCount: '16 Accredited Centers',
    specialistCount: '95+ Senior Surgeons',
  },
  hyderabad: {
    slug: 'hyderabad',
    name: 'Hyderabad (Cyberabad Healthcare Hub)',
    shortName: 'Hyderabad',
    dbCityFilter: 'Hyderabad',
    heroImage: 'https://images.unsplash.com/photo-1609137144813-7d9921338f24?auto=format&fit=crop&q=80&w=1200',
    tagline: 'Global Leader in Multi-Organ Transplants & Robotic Oncology',
    airport: 'Rajiv Gandhi International Airport',
    airportCode: 'HYD',
    airportDistance: '22–32 km (25–35 mins via PVNR Elevated Expressway)',
    frroSupport: 'Integrated FRRO hospital support and priority e-visa endorsement.',
    averageHotelCostUsd: 40,
    languagesSupported: ['English', 'Arabic', 'Telugu', 'Urdu', 'Hindi'],
    overview:
      'Hyderabad is a rapidly growing epicenter of advanced medical technology, famous for performing the highest number of combined heart-lung transplants in Asia. Yashoda Hospitals, KIMS, and Care Hospitals offer affordable world-class tertiary medicine with seamless elevated expressway transit directly from the international airport.',
    keyStrengths: ['Heart-Lung & Liver Transplants', 'Minimal Access & Robotic Laparoscopy', 'Interventional Pulmonology', 'Kidney Transplants'],
    hospitalCount: '12 Accredited Centers',
    specialistCount: '80+ Transplant Chiefs',
  },
  bangalore: {
    slug: 'bangalore',
    name: 'Bangalore (Bengaluru, Silicon Valley Healthcare)',
    shortName: 'Bangalore',
    dbCityFilter: 'Bangalore',
    heroImage: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&q=80&w=1200',
    tagline: 'High-Tech Robotic Surgery, Oncology & Pediatric Cardiology',
    airport: 'Kempegowda International Airport',
    airportCode: 'BLR',
    airportDistance: '35–42 km (45–60 mins)',
    frroSupport: 'Full FRRO assistance and dedicated embassy liaison units.',
    averageHotelCostUsd: 50,
    languagesSupported: ['English', 'Arabic', 'French', 'Kannada', 'Hindi'],
    overview:
      'Bangalore marries Silicon Valley precision with compassionate tertiary healthcare. Narayana Health City (one of the world’s largest heart institutes), Manipal Hospital, and Aster CMI lead groundbreaking innovations in affordable cardiac surgery, genomic oncology, and pediatric bone marrow transplants.',
    keyStrengths: ['Affordable Pediatric & Adult Cardiac Surgery', 'Genomic Oncology & Precision Medicine', 'Microvascular Neuro-intervention', 'BMT & Cell Therapy'],
    hospitalCount: '14 Accredited Centers',
    specialistCount: '85+ Senior Clinicians',
  },
};

export function getCityData(slug: string): CityData | undefined {
  const norm = slug.toLowerCase().trim();
  return CITIES_DATA[norm] || Object.values(CITIES_DATA).find((c) => c.slug === norm || c.dbCityFilter.toLowerCase() === norm);
}
