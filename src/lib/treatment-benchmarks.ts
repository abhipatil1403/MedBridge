export interface TreatmentBenchmark {
  slug: string;
  name: string;
  shortName: string;
  specialty: string;
  specialtyCategory: string;
  minCostUsd: number;
  maxCostUsd: number;
  hospitalStayDays: number;
  recoveryStayDays: number;
  successRate: string;
  procedureOverview: string;
  diagnosticWorkup: string[];
  surgicalTechniques: string[];
  standardInclusions: string[];
  standardExclusions: string[];
  recoveryTimeline: { day: string; milestone: string }[];
  searchKeywords: string[];
}

export const TREATMENT_BENCHMARKS: TreatmentBenchmark[] = [
  {
    slug: 'coronary-artery-bypass-graft-cabg',
    name: 'Coronary Artery Bypass Graft (CABG)',
    shortName: 'CABG Bypass Surgery',
    specialty: 'Cardiology / Cardiac Sciences',
    specialtyCategory: 'Cardiology',
    minCostUsd: 4800,
    maxCostUsd: 6500,
    hospitalStayDays: 7,
    recoveryStayDays: 14,
    successRate: '98.8%',
    procedureOverview:
      'Coronary Artery Bypass Graft (CABG) restores critical blood flow to ischemic heart muscle by rerouting arteries or veins around severe coronary blockages. Top Indian cardiac centers routinely perform beating-heart (off-pump) bypass surgery, bilateral internal mammary artery (BIMA) grafting, and minimally invasive endoscopic vessel harvesting to reduce transfusion requirements and accelerate post-operative mobilization.',
    diagnosticWorkup: [
      'Coronary Angiography (CD review within 30 days)',
      '2D Transthoracic & Doppler Echocardiography',
      'Carotid Doppler Ultrasound (stroke risk screening)',
      'High-Resolution CT Pulmonary Angiogram (if indicated)',
      'Complete Hemogram, Coagulation Profile & Renal Function',
    ],
    surgicalTechniques: [
      'Off-Pump Beating Heart Bypass (OPCAB) without heart-lung machine',
      'Minimally Invasive Direct Coronary Artery Bypass (MIDCAB)',
      'Bilateral Internal Mammary Artery (BIMA) Total Arterial Revascularization',
      'Endoscopic Radial Artery and Saphenous Vein Harvesting',
    ],
    standardInclusions: [
      'Pre-operative anesthesia and cardiac workup panel',
      'Lead Cardiac Surgeon, Second Surgeon & Cardiac Anesthetist fees',
      'Modular Cardiac OT charges with perfusion team',
      '2–3 Days post-operative Cardiothoracic ICU with 1:1 dedicated nursing',
      '4–5 Days private inpatient room including companion stay',
      'Standard surgical consumables, graft clips, and cardiopulmonary pack',
      'Airport tarmac ambulance/car reception and translation support',
    ],
    standardExclusions: [
      'Management of unrelated pre-existing non-cardiac complications',
      'Blood products exceeding standard 2 units (FFP, PRBC)',
      'Take-home post-discharge prescription pharmaceuticals',
      'Extended ICU days beyond protocol due to chronic organ failure',
    ],
    recoveryTimeline: [
      { day: 'Day 1–2', milestone: 'Step-down monitoring in Cardiac ICU, extubation within 6 hours, gentle sitting.' },
      { day: 'Day 3–5', milestone: 'Transfer to private room, unassisted corridor ambulation, pulmonary spirometry.' },
      { day: 'Day 6–7', milestone: 'Sternal stability check, post-op 2D Echo, hospital discharge to recovery apartment.' },
      { day: 'Day 8–14', milestone: 'Outpatient wound inspection, suture removal, cardiologist sign-off & Fit to Fly certificate.' },
    ],
    searchKeywords: ['cabg', 'heart bypass', 'coronary', 'cardiac', 'bypass surgery'],
  },
  {
    slug: 'total-knee-replacement',
    name: 'Total Knee Replacement (Robotic / High-Flexion)',
    shortName: 'Robotic Knee Replacement',
    specialty: 'Orthopedics & Joint Reconstruction',
    specialtyCategory: 'Orthopedics',
    minCostUsd: 4200,
    maxCostUsd: 5500,
    hospitalStayDays: 5,
    recoveryStayDays: 12,
    successRate: '99.1%',
    procedureOverview:
      'Total Knee Arthroplasty resurfaces severely arthritic or traumatized knee joints with FDA-approved titanium, cobalt-chromium, and highly cross-linked polyethylene implants. Leading joint centers in Delhi, Mumbai, and Chennai deploy Stryker Mako and Zimmer ROSA robotic-arm assistance, achieving sub-millimeter component alignment, minimal soft-tissue dissection, and rapid same-day quad-activation.',
    diagnosticWorkup: [
      'Weight-bearing Bilateral Knee X-Rays (AP, Lateral, Skyline views)',
      'Full-leg mechanical alignment scan (Scanogram)',
      'Pre-anesthesia cardiopulmonary clearance panel',
      'MRSA screening and baseline inflammatory markers (ESR, CRP)',
    ],
    surgicalTechniques: [
      'CT-Guided Stryker Mako Robotic Knee Resection',
      'Subvastus minimally invasive quadriceps-sparing approach',
      'Cruciate-retaining vs. posterior-stabilized high-flexion implants',
      'Computer-navigated ligament balancing and kinematic alignment',
    ],
    standardInclusions: [
      'FDA/CE approved US-imported ceramic-coated or high-flexion knee implant',
      'Robotic navigation console consumables and lead surgeon fee',
      '1 Day HDU recovery + 4 Days private room with daily physiotherapy',
      'Continuous Passive Motion (CPM) therapy sessions',
      'Take-home walker, compression stockings, and initial pharmaceuticals',
      'Airport transfer and medical visa documentation',
    ],
    standardExclusions: [
      'Custom 3D patient-matched cutting jigs (optional upgrade)',
      'Management of acute deep vein thrombosis or secondary joint infection',
      'Extended stay beyond protocol',
    ],
    recoveryTimeline: [
      { day: 'Day 1', milestone: 'Robotic surgery, unassisted standing with walker within 6 hours post-op.' },
      { day: 'Day 2–3', milestone: '90-degree active knee flexion, stair climbing practice with physiotherapist.' },
      { day: 'Day 4–5', milestone: 'Discharge with normal gait on walker to hotel apartment.' },
      { day: 'Day 6–12', milestone: 'Daily outpatient rehabilitation, staple removal, Fit to Fly clearance.' },
    ],
    searchKeywords: ['knee', 'knee replacement', 'orthopedics', 'joint replacement', 'tkr'],
  },
  {
    slug: 'total-hip-replacement',
    name: 'Total Hip Replacement (Ceramic-on-Poly)',
    shortName: 'Total Hip Replacement',
    specialty: 'Orthopedics & Joint Reconstruction',
    specialtyCategory: 'Orthopedics',
    minCostUsd: 5200,
    maxCostUsd: 6800,
    hospitalStayDays: 5,
    recoveryStayDays: 14,
    successRate: '98.9%',
    procedureOverview:
      'Total Hip Replacement replaces damaged femoral head and acetabulum with biocompatible modular implants. Utilizing direct anterior or posterior-sparing approaches, Indian surgeons deliver ceramic-on-crosslinked-polyethylene bearings that provide 25+ years of wear longevity and allow patients to resume swimming, driving, and active travel without dislocation anxiety.',
    diagnosticWorkup: [
      'Pelvic & Hip Digital Radiographs (AP view with pelvis)',
      '3D Reconstruction CT Scan for acetabular bone stock planning',
      'Complete pre-op biochemical profile and coagulation matrix',
    ],
    surgicalTechniques: [
      'Direct Anterior Approach (muscle-sparing, zero posterior restrictions)',
      'Uncemented trabecular metal acetabular cup placement',
      'Ceramic Delta femoral head with cross-linked polyethylene liner',
    ],
    standardInclusions: [
      'FDA-approved imported ceramic hip prosthesis system',
      'Senior Joint Replacement Surgeon & Anesthetist fees',
      '5 Days private room stay with dedicated physical rehabilitation',
      'Pre-op cross-matching and standard prophylaxis',
    ],
    standardExclusions: [
      'Revision hip modular stems (if primary revision is required)',
      'Extended rehabilitation facility stays',
    ],
    recoveryTimeline: [
      { day: 'Day 1', milestone: 'Weight-bearing ambulation with physical therapist, pain block taper.' },
      { day: 'Day 2–4', milestone: 'Independent transfers, gait training, stair navigation.' },
      { day: 'Day 5', milestone: 'Discharge with walker to hotel; continuation of home exercise program.' },
      { day: 'Day 6–14', milestone: 'Stitch inspection, transition to single cane, Fit to Fly certificate.' },
    ],
    searchKeywords: ['hip', 'hip replacement', 'thr', 'joint replacement'],
  },
  {
    slug: 'living-donor-liver-transplantation',
    name: 'Living Donor Liver Transplantation (LDLT)',
    shortName: 'Liver Transplantation',
    specialty: 'Hepato-Pancreato-Biliary & Organ Transplants',
    specialtyCategory: 'Organ Transplants',
    minCostUsd: 28000,
    maxCostUsd: 35000,
    hospitalStayDays: 21,
    recoveryStayDays: 45,
    successRate: '96.2%',
    procedureOverview:
      'India is recognized globally as the premier center of excellence for Living Donor Liver Transplantation, performing over 2,500 successful procedures annually. Using advanced 3D liver volumetry and microvascular anastomoses, a healthy family donor donates 50–60% of their liver (right lobe), which completely regenerates in both donor and recipient within 8 to 12 weeks.',
    diagnosticWorkup: [
      'Recipient: Triphasic Liver CT, Upper GI Endoscopy, Cardiopulmonary clearance',
      'Donor: Volumetric CT Scan, MRCP Biliary Mapping, Liver Biopsy, Psychosocial evaluation',
      'State Government Authorization Committee Legal Dossier Preparation',
      'HLA tissue typing & cross-match screening',
    ],
    surgicalTechniques: [
      'Simultaneous dual-room modular OT surgery (Donor Right Hepatectomy + Recipient Explant)',
      'CUSA Ultrasonic surgical aspirator parenchymal transection',
      'Microvascular hepatic artery and portal vein anastomosis under operating microscope',
      'Duct-to-duct biliary reconstruction',
    ],
    standardInclusions: [
      'Both Donor & Recipient hospital admissions, OT charges, and lead transplant team fees',
      '14 Days Recipient Liver Transplant ICU + 7 Days private room recovery',
      '5 Days Donor ICU & room stay',
      'Standard immunosuppressive protocol, CUSA cartridges, and cell-saver consumables',
      'Legal Authorization Committee documentation and embassy affidavit assistance',
    ],
    standardExclusions: [
      'Treatment of acute pre-existing systemic sepsis or multi-organ failure',
      'Plasmapheresis or MARS liver dialysis prior to transplantation',
      'Post-discharge long-term immunosuppression medications (Tacrolimus/Mycophenolate)',
    ],
    recoveryTimeline: [
      { day: 'Week 1', milestone: 'Extubation in Liver ICU, graft function normalization, donor discharge.' },
      { day: 'Week 2–3', milestone: 'Transfer to isolation ward, oral diet, immunosuppression titration.' },
      { day: 'Week 4–6', milestone: 'Twice-weekly outpatient LFTs, ultrasound Doppler graft surveillance.' },
      { day: 'Week 7–8', milestone: 'Final transplant board clearance and Fit to Fly certification.' },
    ],
    searchKeywords: ['liver', 'liver transplant', 'ldlt', 'organ transplant', 'hepatic'],
  },
  {
    slug: 'living-donor-kidney-transplantation',
    name: 'Living Donor Kidney Transplantation',
    shortName: 'Kidney Transplantation',
    specialty: 'Nephrology & Renal Transplants',
    specialtyCategory: 'Organ Transplants',
    minCostUsd: 13500,
    maxCostUsd: 17500,
    hospitalStayDays: 10,
    recoveryStayDays: 30,
    successRate: '98.5%',
    procedureOverview:
      'Renal transplantation provides definitive therapy for end-stage renal disease (ESRD). Indian transplant institutes offer laparoscopic and Da Vinci robotic donor nephrectomy, minimizing donor discomfort and incision size, paired with precise vascular anastomosis in the recipient for immediate graft diuresis.',
    diagnosticWorkup: [
      'Recipient: CT Renal Angiography, Cardiopulmonary evaluation, Viral panel',
      'Donor: CT Angiogram with 3D vascular reconstruction, Renogram (DTPA/EC)',
      'HLA crossmatch (CDC and Flow Cytometry)',
      'Government Authorization Committee compliance dossier',
    ],
    surgicalTechniques: [
      'Laparoscopic / Robotic Donor Nephrectomy',
      'External Iliac vascular anastomosis with 6-0 prolene',
      'Lich-Gregoir ureteroneocystostomy with double-J stent',
    ],
    standardInclusions: [
      'Both Donor & Recipient surgical packages, lead nephrologist and transplant surgeon fees',
      'Donor laparoscopic procedure and 4 days stay',
      'Recipient 5 days Transplant ICU + 5 days isolation room',
      'Induction immunosuppression (Basiliximab/Thymoglobulin per package protocol)',
      'Pre-op hemodialysis sessions required during hospital stay',
    ],
    standardExclusions: [
      'Desensitization protocols for ABO-incompatible or highly sensitized transplants',
      'Long-term post-discharge oral immunosuppressants',
    ],
    recoveryTimeline: [
      { day: 'Day 1–3', milestone: 'Renal graft diuresis, normalization of serum creatinine, donor ambulation.' },
      { day: 'Day 4–7', milestone: 'Donor discharge, recipient transfer from ICU to sterile room.' },
      { day: 'Day 8–10', milestone: 'Recipient discharge, daily outpatient nephrology review.' },
      { day: 'Week 3–4', milestone: 'Cystoscopic removal of DJ stent, Fit to Fly clearance.' },
    ],
    searchKeywords: ['kidney', 'kidney transplant', 'renal', 'nephrology', 'renal transplant'],
  },
  {
    slug: 'brain-tumor-microsurgery',
    name: 'Brain Tumor Microsurgery (Craniotomy & Resection)',
    shortName: 'Brain Tumor Surgery',
    specialty: 'Neurosciences & Neurosurgery',
    specialtyCategory: 'Neurosciences',
    minCostUsd: 6500,
    maxCostUsd: 9500,
    hospitalStayDays: 8,
    recoveryStayDays: 21,
    successRate: '97.4%',
    procedureOverview:
      'Brain tumor microsurgery combines state-of-the-art intraoperative neuro-navigation, functional MRI brain mapping, and Zeiss/Leica high-magnification operating microscopes to achieve maximal safe tumor resection while safeguarding motor, speech, and visual pathways.',
    diagnosticWorkup: [
      'Brain MRI with contrast (T1, T2, FLAIR, DWI, MRS spectroscopy)',
      'Functional MRI (fMRI) for eloquent cortex mapping',
      'Diffusion Tensor Imaging (DTI tractography)',
      'Pre-operative neurological and neuro-ophthalmology assessment',
    ],
    surgicalTechniques: [
      'Neuronavigation-guided tailored craniotomy (Medtronic StealthStation)',
      'Intraoperative neuromonitoring (MEP, SSEP, Cranial Nerve EMG)',
      'Cavron ultrasonic surgical aspirator (CUSA) tumor debulking',
      'Awake craniotomy for tumors in primary speech/language cortex',
    ],
    standardInclusions: [
      'Lead Neurosurgeon, Assistant Neurosurgeon, and Neuro-anesthetist fees',
      '3 Days dedicated Neuro-ICU with ICP and neuro-monitoring',
      '5 Days private room stay with post-op neuro-rehabilitation',
      'Histopathology tissue processing and preliminary immunohistochemistry',
      'Airport transfer, translation, and medical visa concierge',
    ],
    standardExclusions: [
      'Next-generation genomic sequencing / molecular profiling (IDH1, MGMT)',
      'Stereotactic Radiosurgery (CyberKnife / Gamma Knife) if required post-op',
      'Extended ICU ventilator support for deep coma presentations',
    ],
    recoveryTimeline: [
      { day: 'Day 1–3', milestone: 'Neuro-ICU surveillance, post-op MRI contrast study, early sitting.' },
      { day: 'Day 4–6', milestone: 'Step-down room, speech/physiotherapy evaluation, independent walking.' },
      { day: 'Day 7–8', milestone: 'Hospital discharge, continuation of steroid taper in recovery apartment.' },
      { day: 'Day 14–21', milestone: 'Final histopathology review, stitch removal, neurologist travel clearance.' },
    ],
    searchKeywords: ['brain tumor', 'craniotomy', 'neurosurgery', 'glioma', 'meningioma'],
  },
  {
    slug: 'spine-fusion-microsurgery',
    name: 'Spine Fusion Microsurgery (TLIF / Lumbar Arthrodesis)',
    shortName: 'Spine Fusion Surgery',
    specialty: 'Neurosciences & Spine Surgery',
    specialtyCategory: 'Neurosciences',
    minCostUsd: 5600,
    maxCostUsd: 7800,
    hospitalStayDays: 5,
    recoveryStayDays: 14,
    successRate: '98.2%',
    procedureOverview:
      'Transforaminal Lumbar Interbody Fusion (TLIF) stabilizes severe spondylolisthesis, spinal stenosis, and degenerative disc disease through minimally invasive keyhole portals. With O-arm 3D intraoperative imaging and robotic screw navigation, nerve decompression is achieved with minimal muscle stripping.',
    diagnosticWorkup: [
      'High-resolution Lumbosacral Spine MRI',
      'Dynamic Flexion-Extension X-Rays of lumbar spine',
      'Bone Mineral Density (DEXA) scan for pedicle screw pullout assessment',
    ],
    surgicalTechniques: [
      'Minimally Invasive TLIF (MIS-TLIF) through tubular retractors',
      'O-arm 3D navigation for titanium pedicle screw trajectory verification',
      'PEEK / 3D-printed porous titanium interbody cage with bone graft matrix',
    ],
    standardInclusions: [
      'FDA-approved titanium pedicle screws, rods, and interbody cage implants',
      'Operating microscope and spine navigation console charges',
      '5 Days private inpatient room stay with spine physiotherapist',
      'Lumbosacral brace and initial take-home rehabilitation gear',
    ],
    standardExclusions: [
      'Multi-level fusion (>2 discs) requiring extended instrumentation',
      'Bone morphogenetic protein (BMP-2) biological matrix (optional)',
    ],
    recoveryTimeline: [
      { day: 'Day 1', milestone: 'Bedside mobilization with lumbosacral brace, pain control protocol.' },
      { day: 'Day 2–3', milestone: 'Corridor walking, gentle back stabilization exercises, catheter removal.' },
      { day: 'Day 4–5', milestone: 'Discharge with brace to recovery hotel apartment.' },
      { day: 'Day 10–14', milestone: 'Wound review, confirmation of neurological stability, Fit to Fly clearance.' },
    ],
    searchKeywords: ['spine', 'spine fusion', 'tlif', 'scoliosis', 'back surgery'],
  },
  {
    slug: 'ivf-icsi-treatment',
    name: 'IVF with ICSI Treatment Cycle',
    shortName: 'IVF / ICSI Fertility Cycle',
    specialty: 'Reproductive Medicine & Fertility',
    specialtyCategory: 'IVF & Fertility',
    minCostUsd: 3200,
    maxCostUsd: 4500,
    hospitalStayDays: 1,
    recoveryStayDays: 18,
    successRate: '68.5%',
    procedureOverview:
      'In Vitro Fertilization with Intracytoplasmic Sperm Injection (ICSI) provides advanced assisted reproduction for severe male factor subfertility, blocked fallopian tubes, and unexplained reproductive failure. Top Indian IVF labs boast ISO-5 cleanrooms, RI Witness electronic identification systems, and laser-assisted hatching.',
    diagnosticWorkup: [
      'Female: Hormonal panel (AMH, FSH, LH, Estradiol, Prolactin, TSH), Antral Follicle Count USG',
      'Male: Advanced Semen Analysis (WHO 2021) with DNA Fragmentation Index (DFI)',
      'Hysteroscopy or saline infusion sonogram (SIS) for uterine cavity evaluation',
    ],
    surgicalTechniques: [
      'Controlled ovarian stimulation with recombinant gonadotropins',
      'Transvaginal ultrasound-guided oocyte retrieval under short sedation',
      'Intracytoplasmic Sperm Injection (ICSI) under high-power inverted optics',
      'Blastocyst (Day 5) culture in time-lapse embryoscopes (EmbryoScope+)',
    ],
    standardInclusions: [
      'All transvaginal folliculometry ultrasound scans during stimulation cycle',
      'Oocyte retrieval procedure and embryology lab charges',
      'ICSI fertilization and blastocyst culture',
      'Fresh or frozen blastocyst transfer with ultrasound guidance',
      'Initial luteal phase hormonal support medications',
    ],
    standardExclusions: [
      'Preimplantation Genetic Testing for Aneuploidies (PGT-A/NGS testing per embryo)',
      'Subsequent annual blastocyst cryopreservation storage renewal',
      'Donor egg or donor sperm compensation (governed by Indian ART Act 2021)',
    ],
    recoveryTimeline: [
      { day: 'Day 1–10', milestone: 'Ovarian stimulation monitoring, serial estradiol and ultrasound tracking.' },
      { day: 'Day 11–13', milestone: 'Trigger injection, egg retrieval (OPU), sperm collection and ICSI fertilization.' },
      { day: 'Day 16–18', milestone: 'Day 5 Blastocyst transfer, post-transfer rest, Fit to Fly clearance.' },
    ],
    searchKeywords: ['ivf', 'icsi', 'fertility', 'test tube baby', 'infertility'],
  },
];

export function slugifyTreatment(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function getTreatmentBySlug(slug: string): TreatmentBenchmark | undefined {
  const normalized = slug.toLowerCase().trim();
  // 1. Direct match on slug
  const direct = TREATMENT_BENCHMARKS.find((t) => t.slug === normalized);
  if (direct) return direct;

  // 2. Match on keywords
  const keywordMatch = TREATMENT_BENCHMARKS.find((t) =>
    t.searchKeywords.some((k) => normalized.includes(k) || k.includes(normalized))
  );
  if (keywordMatch) return keywordMatch;

  // 3. Match on slugified name
  return TREATMENT_BENCHMARKS.find((t) => slugifyTreatment(t.name) === normalized);
}
