"use client";
import { EditorialDialog } from "@/components/editorial-dialog";

import { useWorkspaceTab } from "@/hooks/use-workspace-tab";
import { useState, useEffect } from "react";
import Link from "@/components/workspace-link";
import {
  Building2,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  AlertTriangle,
  Plus,
  Send,
  Bed,
  Scale,
  Award,
  Users,
  Video,
  FileCheck,
  Calendar,
  Clock,
  ExternalLink,
  Edit,
  X,
  Stethoscope,
  DollarSign,
  FileText,
  UserCheck,
} from "lucide-react";
import { ProviderCheckins } from "@/components/provider-checkins";
import { PriceDisplay } from "@/components/price-display";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";

export function ProviderClient({
  hospital,
  initialDoctors = [],
  initialQuoteRequests = [],
  initialTeleconsultations = [],
  initialVisaCases = [],
  claimedHospitals = [],
  checkins = [],
  pendingReviewIds = [],
}: {
  hospital: any;
  initialDoctors: any[];
  initialQuoteRequests: any[];
  initialTeleconsultations: any[];
  initialVisaCases: any[];
  claimedHospitals?: any[];
  checkins?: any[];
  pendingReviewIds?: string[];
}) {
  const [feedback, setFeedback] = useState("");
  const [activeTab, setActiveTab] = useWorkspaceTab(
    ["rfps", "doctors", "consultations", "visa", "facilities"] as const,
    "rfps",
  );

  // Live Supabase Realtime synchronization across teleconsultations, quote requests, and doctors
  useRealtimeSync([
    "case_messages",
    "compliance_reviews",
    "teleconsultations",
    "quote_requests",
    "quotes",
    "cases",
    "visa_letters",
    "doctors",
    "hospitals",
  ]);

  // 1. Doctors Roster State
  const [doctors, setDoctors] = useState<any[]>(initialDoctors);
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);
  const [docName, setDocName] = useState("");
  const [docSpecialty, setDocSpecialty] = useState("");
  const [docSubSpecialty, setDocSubSpecialty] = useState("");
  const [docQualifications, setDocQualifications] = useState("");
  const [docRegNumber, setDocRegNumber] = useState("");
  const [docExp, setDocExp] = useState("");
  const [docFee, setDocFee] = useState("");
  const [docLanguages, setDocLanguages] = useState("");
  const [docBio, setDocBio] = useState("");
  const [scanningDocBio, setScanningDocBio] = useState(false);
  const [docBioScanResult, setDocBioScanResult] = useState<any>(null);
  const [addingDoctor, setAddingDoctor] = useState(false);

  // Edit Doctor Modal State
  const [editingDoctor, setEditingDoctor] = useState<any>(null);
  const [editFee, setEditFee] = useState("");
  const [editExp, setEditExp] = useState("");
  const [editQualifications, setEditQualifications] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);
  const [savingDoctorEdit, setSavingDoctorEdit] = useState(false);

  // 2. Quote Requests (quote requests) State
  const [quoteRequests, setQuoteRequests] =
    useState<any[]>(initialQuoteRequests);
  const [selectedRfq, setSelectedRfq] = useState<any>(null);
  const [quoteDoctorId, setQuoteDoctorId] = useState("");
  const [quoteProcedure, setQuoteProcedure] = useState("");
  const [quoteAmount, setQuoteAmount] = useState("");
  const [quoteStayDays, setQuoteStayDays] = useState("");
  const [quoteIcuDays, setQuoteIcuDays] = useState("");
  const [quoteInclusions, setQuoteInclusions] = useState("");
  const [quoteExclusions, setQuoteExclusions] = useState("");
  const [quoteValidity, setQuoteValidity] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  );
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [autoDraftingQuote, setAutoDraftingQuote] = useState(false);
  const [autoDraftRationale, setAutoDraftRationale] = useState<string | null>(
    null,
  );

  // 3. Teleconsultations State
  const [teleconsultations, setTeleconsultations] = useState<any[]>(
    initialTeleconsultations,
  );
  const [confirmingConsult, setConfirmingConsult] = useState<any>(null);
  const [confirmedSlot, setConfirmedSlot] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16),
  );
  const [meetingLink, setMeetingLink] = useState("");
  const [confirmingSlot, setConfirmingSlot] = useState(false);

  // Written notes modal
  const [notesConsult, setNotesConsult] = useState<any>(null);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [submittingNotes, setSubmittingNotes] = useState(false);

  // 4. Visa Letters State
  const [visaCases, setVisaCases] = useState<any[]>(initialVisaCases);
  const [issuingVisaCase, setIssuingVisaCase] = useState<any>(null);
  const [visaRefNo, setVisaRefNo] = useState("");
  const [visaSignatory, setVisaSignatory] = useState("");
  const [visaDocUrl, setVisaDocUrl] = useState("");
  const [issuingVisa, setIssuingVisa] = useState(false);

  // 5. Facilities Bed Count State
  const [hospitals, setHospitals] = useState<any[]>(
    claimedHospitals.length ? claimedHospitals : [hospital],
  );
  const [editingHospital, setEditingHospital] = useState<any>(null);
  const [newBedCount, setNewBedCount] = useState<string>("");
  const [savingCapacity, setSavingCapacity] = useState(false);

  // Real-Time Compliance Scan for Doctor Bio
  const handleScanDoctorBio = async () => {
    if (!docBio.trim() || scanningDocBio) return;
    setScanningDocBio(true);
    try {
      const res = await fetch("/api/ai/compliance-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: docBio }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Compliance scan unavailable");
      setDocBioScanResult(data.analysis);
    } catch (e: any) {
      setFeedback("Error scanning doctor bio: " + e.message);
    } finally {
      setScanningDocBio(false);
    }
  };

  // Add New Doctor Submit
  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addingDoctor) return;
    setAddingDoctor(true);

    try {
      const res = await fetch("/api/doctors/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hospitalId: hospital.id,
          fullName: docName,
          specialty: docSpecialty,
          subSpecialty: docSubSpecialty,
          qualifications: docQualifications,
          registrationNumber: docRegNumber,
          yearsOfExperience: parseInt(docExp, 10) || 0,
          teleconsultFeeUsd: parseFloat(docFee) || 0,
          languagesSpoken: docLanguages
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          bio: docBio,
          city: hospital.city || "Delhi",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to add doctor");
      }

      setDoctors((prev) => [data.doctor, ...prev]);
      setShowAddDoctorModal(false);
      setDocName("");
      setDocBioScanResult(null);
      setFeedback(
        "Specialist saved to your hospital roster. Review the compliance status before publishing.",
      );
    } catch (err: any) {
      setFeedback("Error: " + err.message);
    } finally {
      setAddingDoctor(false);
    }
  };

  // Open Edit Doctor Modal
  const openEditDoctor = (doc: any) => {
    setEditingDoctor(doc);
    setEditFee(doc.teleconsult_fee_usd?.toString() || "");
    setEditExp(doc.years_of_experience?.toString() || "");
    setEditQualifications(doc.qualifications || "");
    setEditIsActive(doc.is_claimed !== false);
  };

  // Save Doctor Edit
  const handleSaveDoctorEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoctor || savingDoctorEdit) return;
    setSavingDoctorEdit(true);

    try {
      const res = await fetch("/api/doctors/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: editingDoctor.id,
          teleconsultFeeUsd: parseFloat(editFee) || 0,
          yearsOfExperience: parseInt(editExp, 10) || 0,
          qualifications: editQualifications,
          isClaimed: editIsActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update doctor");

      setDoctors((prev) =>
        prev.map((d) =>
          d.id === editingDoctor.id ? { ...d, ...data.doctor } : d,
        ),
      );
      setEditingDoctor(null);
      setFeedback("Specialist credentials updated!");
    } catch (err: any) {
      setFeedback("Error: " + err.message);
    } finally {
      setSavingDoctorEdit(false);
    }
  };

  // Submit Itemized Treatment Quote from Hospital IPD
  const handleAutoDraftQuote = async () => {
    if (!selectedRfq || autoDraftingQuote) return;
    setAutoDraftingQuote(true);
    setAutoDraftRationale(null);
    try {
      const res = await fetch("/api/ai/draft-hospital-quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rfqId: selectedRfq.id,
          caseId: selectedRfq.case_id,
          hospitalId: hospital.id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.draft) {
        throw new Error(data.error || "Failed to auto-draft quote");
      }
      const d = data.draft;
      if (d.doctor_id) setQuoteDoctorId(d.doctor_id);
      if (d.treatment_plan_summary) setQuoteProcedure(d.treatment_plan_summary);
      setQuoteAmount(
        d.total_amount_usd == null ? "" : String(d.total_amount_usd),
      );
      setQuoteStayDays(
        d.estimated_stay_days == null ? "" : String(d.estimated_stay_days),
      );
      if (d.icu_days != null) setQuoteIcuDays(String(d.icu_days));
      if (Array.isArray(d.inclusions))
        setQuoteInclusions(d.inclusions.join(", "));
      if (Array.isArray(d.exclusions))
        setQuoteExclusions(d.exclusions.join(", "));
      if (d.match_rationale) setAutoDraftRationale(d.match_rationale);
    } catch (err: any) {
      setFeedback("" + err.message);
    } finally {
      setAutoDraftingQuote(false);
    }
  };

  const handleSubmitItemizedQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRfq || submittingQuote) return;
    setSubmittingQuote(true);

    try {
      const incList = quoteInclusions
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const excList = quoteExclusions
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/quote-requests/submit-quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteRequestId: selectedRfq.id,
          doctorId: quoteDoctorId || undefined,
          treatmentPlanSummary: quoteProcedure,
          amountUsd: parseFloat(quoteAmount),
          stayDays: parseInt(quoteStayDays, 10),
          icuDays: parseInt(quoteIcuDays, 10),
          inclusions: incList,
          exclusions: excList,
          validUntil: quoteValidity,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit quote");

      // Update local quote request status
      setQuoteRequests((prev) =>
        prev.map((r) =>
          r.id === selectedRfq.id ? { ...r, status: "quote_submitted" } : r,
        ),
      );

      setSelectedRfq(null);
      setFeedback(
        "Official itemized hospital quote submitted! It is now pending MedBridge coordinator verification before delivery to patient.",
      );
    } catch (err: any) {
      setFeedback("Error submitting quote: " + err.message);
    } finally {
      setSubmittingQuote(false);
    }
  };

  // Confirm Teleconsultation Slot & Link
  const handleConfirmConsult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmingConsult || confirmingSlot) return;
    setConfirmingSlot(true);

    try {
      const res = await fetch("/api/teleconsultations/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teleconsultationId: confirmingConsult.id,
          confirmedSlot,
          meetingLink,
        }),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to confirm teleconsultation");

      setTeleconsultations((prev) =>
        prev.map((c) =>
          c.id === confirmingConsult.id
            ? {
                ...c,
                status: "confirmed",
                confirmed_slot: confirmedSlot,
                meeting_link: meetingLink,
              }
            : c,
        ),
      );
      setConfirmingConsult(null);
      setFeedback(
        "Teleconsultation confirmed. The meeting link is now available in the patient tracker.",
      );
    } catch (err: any) {
      setFeedback("Error: " + err.message);
    } finally {
      setConfirmingSlot(false);
    }
  };

  // Submit Doctor Clinical Notes
  const handleSubmitClinicalNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notesConsult || submittingNotes) return;
    setSubmittingNotes(true);

    try {
      const res = await fetch("/api/teleconsultations/submit-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teleconsultationId: notesConsult.id,
          summaryNotes: doctorNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to submit clinical notes");

      setTeleconsultations((prev) =>
        prev.map((c) =>
          c.id === notesConsult.id
            ? { ...c, status: "completed", doctor_summary_notes: doctorNotes }
            : c,
        ),
      );
      setNotesConsult(null);
      setFeedback(
        "Clinical summary and second opinion notes delivered to patient portal!",
      );
    } catch (err: any) {
      setFeedback("Error: " + err.message);
    } finally {
      setSubmittingNotes(false);
    }
  };

  // Issue Official Visa Letter
  const handleIssueVisaLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issuingVisaCase || issuingVisa) return;
    setIssuingVisa(true);

    try {
      const res = await fetch("/api/cases/issue-visa-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: issuingVisaCase.id,
          visaLetterUrl: visaDocUrl,
          refNumber: visaRefNo,
          signatory: visaSignatory,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to issue visa letter");

      setVisaCases((prev) =>
        prev.map((c) =>
          c.id === issuingVisaCase.id
            ? {
                ...c,
                visa_invitation_status: "issued",
                visa_letter_url: visaDocUrl,
              }
            : c,
        ),
      );
      setIssuingVisaCase(null);
      setFeedback(
        "Official Indian Medical Visa Invitation Letter issued and delivered to patient vault!",
      );
    } catch (err: any) {
      setFeedback("Error: " + err.message);
    } finally {
      setIssuingVisa(false);
    }
  };

  // Update Bed Capacity
  const handleUpdateBedCapacity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHospital || savingCapacity) return;
    setSavingCapacity(true);
    try {
      const res = await fetch("/api/provider/update-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hospitalId: editingHospital.id,
          bedCount: Number(newBedCount),
        }),
      });
      if (!res.ok) throw new Error("Failed to update bed capacity");
      setHospitals((prev) =>
        prev.map((h) =>
          h.id === editingHospital.id
            ? { ...h, bed_count: Number(newBedCount) }
            : h,
        ),
      );
      setEditingHospital(null);
      setFeedback("Bed capacity updated in verified hospital registry.");
    } catch (err: any) {
      setFeedback("Error: " + err.message);
    } finally {
      setSavingCapacity(false);
    }
  };

  useEffect(() => setDoctors(initialDoctors), [initialDoctors]);
  useEffect(
    () => setQuoteRequests(initialQuoteRequests),
    [initialQuoteRequests],
  );
  useEffect(
    () => setTeleconsultations(initialTeleconsultations),
    [initialTeleconsultations],
  );
  useEffect(() => setVisaCases(initialVisaCases), [initialVisaCases]);
  useEffect(
    () => setHospitals(claimedHospitals.length ? claimedHospitals : [hospital]),
    [claimedHospitals, hospital],
  );

  return (
    <div className="space-y-5">
      {feedback && (
        <p
          role="status"
          className="fixed bottom-5 left-5 right-5 z-[150] mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg"
        >
          {feedback}
        </p>
      )}
      {/* Hospital Identity Header Card */}
      <div className="bg-white rounded-xl p-5 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-lg bg-[#0B5C4C]/10 text-[#0B5C4C] border border-[#0B5C4C]/20 flex items-center justify-center">
            <Building2 className="w-6 h-6" strokeWidth={1.35} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-medium text-[#0B1F3A] tracking-tight">
                {hospital.name}
              </h2>
              <span className="bg-[#D99B26]/10 text-[#0B1F3A] text-sm font-semibold px-2 py-0.5 rounded-md border border-[#D99B26]/30">
                {hospital.accreditations?.join(" · ") ||
                  "Accreditations not provided"}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              City:{" "}
              <strong className="text-[#0B1F3A] font-semibold">
                {hospital.city}, India
              </strong>{" "}
              · Beds:{" "}
              <strong className="text-[#0B1F3A] font-semibold tabular-nums">
                {hospital.bed_count ?? "Not provided"} Beds
              </strong>{" "}
            </p>
          </div>
        </div>

        {/* Quick Summary Badges */}
        <div className="flex items-center gap-2.5 text-sm">
          <div className="px-3 py-1.5 text-center border-t border-slate-200/80">
            <span className="text-sm text-slate-500 block font-medium">
              Awaiting response
            </span>
            <span className="font-medium text-[#D99B26] text-sm tabular-nums">
              {
                quoteRequests.filter((r) => r.status === "pending_hospital")
                  .length
              }
            </span>
          </div>
          <div className="px-3 py-1.5 text-center border-t border-slate-200/80">
            <span className="text-sm text-slate-500 block font-medium">
              Specialists
            </span>
            <span className="font-medium text-[#0B5C4C] text-sm tabular-nums">
              {doctors.length}
            </span>
          </div>
          <div className="px-3 py-1.5 text-center border-t border-slate-200/80">
            <span className="text-sm text-slate-500 block font-medium">
              Teleconsults
            </span>
            <span className="font-medium text-[#0B1F3A] text-sm tabular-nums">
              {teleconsultations.length}
            </span>
          </div>
        </div>
      </div>

      {/* 5 Dedicated Hairline Tabs Navigation */}
      <div className="workspace-tabs">
        <button
          aria-selected={activeTab === "rfps"}
          role="tab"
          onClick={() => setActiveTab("rfps")}
          className={`py-2.5 px-3.5 rounded-t-lg transition border-b-2 flex-shrink-0 flex items-center gap-1.5 ${
            activeTab === "rfps"
              ? "border-[#0B5C4C] text-[#0B5C4C] bg-white font-semibold"
              : "border-transparent text-slate-500 hover:text-[#0B1F3A]"
          }`}
        >
          <Send className="w-3.5 h-3.5 text-[#0B5C4C]" strokeWidth={1.35} />
          <span>Quote requests ({quoteRequests.length})</span>
        </button>

        <button
          aria-selected={activeTab === "doctors"}
          role="tab"
          onClick={() => setActiveTab("doctors")}
          className={`py-2.5 px-3.5 rounded-t-lg transition border-b-2 flex-shrink-0 flex items-center gap-1.5 ${
            activeTab === "doctors"
              ? "border-[#0B5C4C] text-[#0B5C4C] bg-white font-semibold"
              : "border-transparent text-slate-500 hover:text-[#0B1F3A]"
          }`}
        >
          <Stethoscope
            className="w-3.5 h-3.5 text-[#0B5C4C]"
            strokeWidth={1.35}
          />
          <span>Specialists ({doctors.length})</span>
        </button>

        <button
          aria-selected={activeTab === "consultations"}
          role="tab"
          onClick={() => setActiveTab("consultations")}
          className={`py-2.5 px-3.5 rounded-t-lg transition border-b-2 flex-shrink-0 flex items-center gap-1.5 ${
            activeTab === "consultations"
              ? "border-[#0B5C4C] text-[#0B5C4C] bg-white font-semibold"
              : "border-transparent text-slate-500 hover:text-[#0B1F3A]"
          }`}
        >
          <Video className="w-3.5 h-3.5 text-[#0B5C4C]" strokeWidth={1.35} />
          <span>Teleconsultations ({teleconsultations.length})</span>
        </button>

        <button
          aria-selected={activeTab === "visa"}
          role="tab"
          onClick={() => setActiveTab("visa")}
          className={`py-2.5 px-3.5 rounded-t-lg transition border-b-2 flex-shrink-0 flex items-center gap-1.5 ${
            activeTab === "visa"
              ? "border-[#0B5C4C] text-[#0B5C4C] bg-white font-semibold"
              : "border-transparent text-slate-500 hover:text-[#0B1F3A]"
          }`}
        >
          <FileCheck
            className="w-3.5 h-3.5 text-[#0B5C4C]"
            strokeWidth={1.35}
          />
          <span>Visa Letters ({visaCases.length})</span>
        </button>

        <button
          aria-selected={activeTab === "facilities"}
          role="tab"
          onClick={() => setActiveTab("facilities")}
          className={`py-2.5 px-3.5 rounded-t-lg transition border-b-2 flex-shrink-0 flex items-center gap-1.5 ${
            activeTab === "facilities"
              ? "border-[#0B5C4C] text-[#0B5C4C] bg-white font-semibold"
              : "border-transparent text-slate-500 hover:text-[#0B1F3A]"
          }`}
        >
          <Bed className="w-3.5 h-3.5 text-[#0B5C4C]" strokeWidth={1.35} />
          <span>Facilities</span>
        </button>
      </div>

      {/* TAB 1: DOCTORS ROSTER */}
      {activeTab === "doctors" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-medium text-base text-slate-900">
                Department Specialists & Consultants
              </h3>
              <p className="text-sm text-slate-500">
                Availability, fees and credentials.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setFeedback("");
                setShowAddDoctorModal(true);
                setDocBioScanResult(null);
              }}
              className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-1.5 transition "
            >
              <Plus strokeWidth={1.35} className="w-4 h-4" />
              <span>Add New Specialist</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {doctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-xl p-5 border border-slate-200/80 flex flex-col justify-between space-y-4 hover: transition"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 text-[#0B5C4C] overflow-hidden flex items-center justify-center font-medium flex-shrink-0">
                      {doc.image_url ? (
                        <img
                          src={doc.image_url}
                          alt={doc.full_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <UserCheck strokeWidth={1.35} className="w-6 h-6" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h4
                          className="font-medium text-sm text-slate-900 truncate"
                          title={doc.full_name}
                        >
                          {doc.full_name}
                        </h4>
                        <span
                          className={`text-sm font-medium px-1.5 py-0.2 rounded uppercase ${
                            doc.compliance === "CLEAN"
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {doc.compliance || "CLEAN"}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 font-medium truncate">
                        {doc.specialty}
                      </p>
                      <p className="text-sm text-slate-400 truncate">
                        {doc.qualifications || "MBBS, MD"}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 space-y-1.5 text-sm border-t border-slate-200/80">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-sm">
                        Experience:
                      </span>
                      <strong className="text-slate-800">
                        {doc.years_of_experience ?? "Not provided"}+ Years
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-sm">
                        Teleconsult Fee:
                      </span>
                      {doc.teleconsult_fee_usd != null ? (
                        <PriceDisplay
                          amount={doc.teleconsult_fee_usd}
                          className="font-medium text-[#0B5C4C]"
                        />
                      ) : (
                        <span>Not provided</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-sm">Languages:</span>
                      <span className="text-slate-700 font-medium text-sm truncate max-w-[140px]">
                        {Array.isArray(doc.languages_spoken)
                          ? doc.languages_spoken.join(", ")
                          : "Not provided"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-emerald-700 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
                    <span>
                      {pendingReviewIds.includes(doc.id)
                        ? "Awaiting review"
                        : doc.verification === "Disputed"
                          ? "Held from public listing"
                          : doc.is_claimed
                            ? "Claimed profile"
                            : "Not claimed"}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditDoctor(doc)}
                    className="bg-slate-50 hover:bg-gray-100 text-slate-700 px-3 py-1.5 rounded-xl text-sm font-semibold border flex items-center gap-1 transition"
                  >
                    <Edit
                      strokeWidth={1.35}
                      className="w-3 h-3 text-[#0B5C4C]"
                    />
                    <span>Edit Profile</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INCOMING quote requests & QUOTE SUBMISSION */}
      {activeTab === "rfps" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-medium text-base text-slate-900">
                Hospital quote requests ({quoteRequests.length})
              </h3>
              <p className="text-sm text-slate-500">
                Review quote requests and submit quotes.
              </p>
            </div>
          </div>

          {quoteRequests.length > 0 ? (
            <div className="space-y-3">
              {quoteRequests.map((rfq) => {
                const c = rfq.case;
                const isPending = rfq.status === "pending_hospital";

                return (
                  <div
                    key={rfq.id}
                    className="bg-white rounded-xl p-6 border border-slate-200/80 space-y-4 hover:border-slate-200/80 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-200/80">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-slate-900">
                            {c?.case_number || "Case Inquiry"}
                          </span>
                          <span className="bg-blue-50 text-blue-800 text-sm font-medium px-2 py-0.5 rounded-full border border-blue-200">
                            {c?.target_specialty || "Specialty not specified"}
                          </span>
                          <span
                            className={`text-sm font-medium px-2.5 py-0.5 rounded-full ${
                              isPending
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {isPending
                              ? "Awaiting quote"
                              : rfq.status === "quote_submitted"
                                ? "Quote submitted"
                                : rfq.status?.replaceAll("_", " ")}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mt-0.5">
                          Patient:{" "}
                          <strong>
                            {(c?.patient as any)?.full_name ||
                              "International Patient"}
                          </strong>{" "}
                          · Passport Country:{" "}
                          <strong>
                            {c?.passport_country || "Not provided"}
                          </strong>{" "}
                          · Dispatched:{" "}
                          {new Date(rfq.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      {isPending && (
                        <button
                          type="button"
                          onClick={() => {
                            setFeedback("");
                            setSelectedRfq(rfq);
                            setQuoteAmount("");
                            setQuoteStayDays("");
                            setQuoteIcuDays("");
                            setQuoteDoctorId("");
                            setQuoteInclusions("");
                            setQuoteExclusions("");
                            setAutoDraftRationale(null);
                            setQuoteProcedure(c?.condition_summary || "");
                          }}
                          className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition "
                        >
                          <Plus strokeWidth={1.35} className="w-3.5 h-3.5" />
                          <span>Submit Itemized Quote</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="p-3.5 space-y-1 border-t border-slate-200/80">
                        <span className="text-slate-400 block font-semibold text-sm">
                          Patient Clinical Summary:
                        </span>
                        <p className="text-slate-800 leading-relaxed">
                          {c?.condition_summary ||
                            "No clinical summary provided."}
                        </p>
                      </div>

                      <div className="p-3.5 space-y-1 border-t border-slate-200/80">
                        <span className="text-[#0B5C4C] block font-semibold text-sm">
                          Coordinator Notes for Hospital:
                        </span>
                        <p className="text-slate-800 leading-relaxed">
                          {rfq.clinical_notes_for_hospital ||
                            "No additional notes provided."}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white p-12 text-center rounded-xl border border-slate-200/80 text-slate-500 space-y-2">
              <Send
                strokeWidth={1.35}
                className="w-10 h-10 text-gray-300 mx-auto"
              />
              <h4 className="font-medium text-base text-slate-800">
                No quote requests yet
              </h4>
              <p className="text-sm max-w-sm mx-auto">
                No quote requests have been sent to {hospital.name} yet.
                Requests appear here after a patient or coordinator selects this
                hospital.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TELECONSULTATIONS & SECOND OPINIONS */}
      {activeTab === "consultations" && (
        <div className="space-y-4">
          <ProviderCheckins messages={checkins} />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-medium text-base text-slate-900">
                Telemedicine & Second Opinions Center (
                {teleconsultations.length})
              </h3>
              <p className="text-sm text-slate-500">
                Confirm slots and submit notes.
              </p>
            </div>
          </div>

          {teleconsultations.length > 0 ? (
            <div className="space-y-3">
              {teleconsultations.map((tc) => {
                const isRequested = tc.status === "requested";
                const isConfirmed = tc.status === "confirmed";
                const isCompleted = tc.status === "completed";

                return (
                  <div
                    key={tc.id}
                    className="bg-white rounded-xl p-6 border border-slate-200/80 space-y-4 hover:border-slate-200/80 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-200/80">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-slate-900 capitalize">
                            {tc.consult_type?.replace("_", " ") ||
                              "Video Consultation"}
                          </span>
                          <span
                            className={`text-sm font-medium px-2.5 py-0.5 rounded-full ${
                              isCompleted
                                ? "bg-emerald-100 text-emerald-800"
                                : isConfirmed
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {tc.status?.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mt-0.5">
                          Patient:{" "}
                          <strong>
                            {(tc.patient as any)?.full_name ||
                              "International Patient"}
                          </strong>{" "}
                          · Assigned Doctor:{" "}
                          <strong>
                            {tc.doctor?.full_name || "Senior Specialist"}
                          </strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {isRequested && (
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback("");
                              setConfirmingConsult(tc);
                              setConfirmedSlot(
                                tc.preferred_slot ||
                                  new Date().toISOString().slice(0, 16),
                              );
                            }}
                            className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition "
                          >
                            <Calendar
                              strokeWidth={1.35}
                              className="w-3.5 h-3.5"
                            />
                            <span>Confirm Slot & Link</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setFeedback("");
                            setNotesConsult(tc);
                            if (tc.doctor_summary_notes)
                              setDoctorNotes(tc.doctor_summary_notes);
                          }}
                          className="bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition"
                        >
                          <FileText
                            strokeWidth={1.35}
                            className="w-3.5 h-3.5 text-[#0B5C4C]"
                          />
                          <span>
                            {tc.doctor_summary_notes
                              ? "Update Notes"
                              : "Submit Clinical Opinion"}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                      <div className="p-3 border-t border-slate-200/80">
                        <span className="text-slate-400 block text-sm">
                          Preferred Timing:
                        </span>
                        <strong className="text-slate-800">
                          {new Date(
                            tc.preferred_slot || tc.created_at,
                          ).toLocaleString()}
                        </strong>
                      </div>
                      <div className="p-3 border-t border-slate-200/80">
                        <span className="text-slate-400 block text-sm">
                          Consultation Fee:
                        </span>
                        {tc.fee_usd != null ? (
                          <PriceDisplay
                            amount={tc.fee_usd}
                            className="font-medium text-[#0B5C4C]"
                          />
                        ) : (
                          <span>Not provided</span>
                        )}
                      </div>
                      <div className="p-3 border-t border-slate-200/80">
                        <span className="text-slate-400 block text-sm">
                          Meeting URL:
                        </span>
                        {tc.meeting_link ? (
                          <a
                            href={tc.meeting_link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#0B5C4C] font-semibold underline truncate block"
                          >
                            {tc.meeting_link}
                          </a>
                        ) : (
                          <span className="text-slate-400 italic">
                            Pending Confirmation
                          </span>
                        )}
                      </div>
                    </div>

                    {tc.doctor_summary_notes && (
                      <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-100 text-sm space-y-1">
                        <span className="font-medium text-emerald-900 block text-sm">
                          Submitted Clinical Second Opinion Notes:
                        </span>
                        <p className="text-slate-700 leading-relaxed">
                          {tc.doctor_summary_notes}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white p-12 text-center rounded-xl border border-slate-200/80 text-slate-500 space-y-2">
              <Video
                strokeWidth={1.35}
                className="w-10 h-10 text-gray-300 mx-auto"
              />
              <h4 className="font-medium text-base text-slate-800">
                No Active Consultations
              </h4>
              <p className="text-sm max-w-sm mx-auto">
                No consultation requests yet.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: VISA INVITATION LETTERS */}
      {activeTab === "visa" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-medium text-base text-slate-900">
                Indian Medical Visa (e-Med) Invitation Letters (
                {visaCases.length})
              </h3>
              <p className="text-sm text-slate-500">
                Upload hospital invitation letters.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {visaCases.map((vc) => {
              const hasLetter =
                vc.visa_invitation_status === "issued" && vc.visa_letter_url;
              const isRequested = vc.visa_invitation_status === "requested";

              return (
                <div
                  key={vc.id}
                  className="bg-white rounded-xl p-6 border border-slate-200/80 space-y-4 hover:border-slate-200/80 transition"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-200/80">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-slate-900">
                          {vc.case_number}
                        </span>
                        <span className="bg-purple-50 text-purple-800 text-sm font-medium px-2 py-0.5 rounded-full border border-purple-200">
                          {vc.target_specialty}
                        </span>
                        <span
                          className={`text-sm font-medium px-2.5 py-0.5 rounded-full ${
                            hasLetter
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {hasLetter
                            ? "✓ Letter Issued & Uploaded"
                            : "Awaiting Hospital Letter"}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-0.5">
                        Patient:{" "}
                        <strong>
                          {(vc.patient as any)?.full_name ||
                            "International Patient"}
                        </strong>{" "}
                        · Passport Country:{" "}
                        <strong>{vc.passport_country || "Not provided"}</strong>{" "}
                        · Companions: <strong>{vc.companion_count ?? 0}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {hasLetter ? (
                        <a
                          href={vc.visa_letter_url}
                          target="_blank"
                          rel="noreferrer"
                          className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition"
                        >
                          <FileCheck
                            strokeWidth={1.35}
                            className="w-3.5 h-3.5 text-emerald-600"
                          />
                          <span>View Official Letter</span>
                          <ExternalLink
                            strokeWidth={1.35}
                            className="w-3 h-3 ml-0.5"
                          />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setFeedback("");
                            setIssuingVisaCase(vc);
                            setVisaRefNo(
                              `INV-${new Date().getFullYear()}-${vc.case_number.slice(-4)}`,
                            );
                          }}
                          className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition "
                        >
                          <Plus strokeWidth={1.35} className="w-3.5 h-3.5" />
                          <span>Issue Official Visa Letter</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                    <div className="p-3 border-t border-slate-200/80">
                      <span className="text-slate-400 block text-sm">
                        Proposed Arrival:
                      </span>
                      <strong className="text-slate-800">
                        {vc.arrival_datetime
                          ? new Date(vc.arrival_datetime).toLocaleDateString()
                          : "Not provided"}
                      </strong>
                    </div>
                    <div className="p-3 border-t border-slate-200/80">
                      <span className="text-slate-400 block text-sm">
                        Flight No:
                      </span>
                      <strong className="text-slate-800">
                        {vc.arrival_flight_number || "Not provided"}
                      </strong>
                    </div>
                    <div className="p-3 border-t border-slate-200/80">
                      <span className="text-slate-400 block text-sm">
                        Hospital Desk Status:
                      </span>
                      <strong className="text-emerald-700">
                        Check booking details
                      </strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: FACILITIES & BED CAPACITY */}
      {activeTab === "facilities" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-medium text-base text-slate-900">
                Hospital Infrastructure & Bed Capacities
              </h3>
              <p className="text-sm text-slate-500">
                Update verified bed inventory and facility credentials on the
                national registry.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hospitals.map((h) => (
              <div
                key={h.id}
                className="bg-white rounded-xl p-6 border border-slate-200/80 space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-medium text-base text-slate-900">
                      {h.name}
                    </h4>
                    <p className="text-sm text-slate-500">{h.city}, India</p>
                  </div>
                  <span className="bg-[#FAFAF9] text-[#0B5C4C] text-sm font-medium px-3 py-1 rounded-full border border-[#0B5C4C]/20">
                    {h.accreditation?.join(" + ") || "JCI Accredited"}
                  </span>
                </div>

                <div className="p-4 flex items-center justify-between border-t border-slate-200/80">
                  <div>
                    <span className="text-sm text-slate-400 block">
                      Total Certified Beds
                    </span>
                    <strong className="text-2xl font-medium text-slate-900">
                      {h.bed_count ?? "Not provided"} Beds
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedback("");
                      setEditingHospital(h);
                      setNewBedCount(h.bed_count?.toString() || "650");
                    }}
                    className="bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition"
                  >
                    <Edit
                      strokeWidth={1.35}
                      className="w-3.5 h-3.5 text-[#0B5C4C]"
                    />
                    <span>Update Capacity</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 1: Add New Specialist (with Groq Clause 6.1 Compliance Scanner) */}
      {showAddDoctorModal && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Add specialist"
          onClose={() => setShowAddDoctorModal(false)}
          widthClass="max-w-xl"
        >
          <div className="bg-white rounded-xl max-w-xl w-full p-6 sm:p-8  space-y-5 max-h-[90vh] overflow-y-auto text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Stethoscope
                  strokeWidth={1.35}
                  className="w-5 h-5 text-[#0B5C4C]"
                />
                <h3 className="font-medium text-base text-slate-900">
                  Add specialist
                </h3>
              </div>
              <button
                onClick={() => setShowAddDoctorModal(false)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddDoctor} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Doctor Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Rajesh Sharma"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Registration / License No.
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MCI-18492"
                    value={docRegNumber}
                    onChange={(e) => setDocRegNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Specialty
                  </label>
                  <input
                    type="text"
                    required
                    value={docSpecialty}
                    onChange={(e) => setDocSpecialty(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Sub-Specialty
                  </label>
                  <input
                    type="text"
                    value={docSubSpecialty}
                    onChange={(e) => setDocSubSpecialty(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Qualifications
                  </label>
                  <input
                    type="text"
                    required
                    value={docQualifications}
                    onChange={(e) => setDocQualifications(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Experience (Yrs)
                  </label>
                  <input
                    type="number"
                    required
                    value={docExp}
                    onChange={(e) => setDocExp(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Teleconsult (USD)
                  </label>
                  <input
                    type="number"
                    required
                    value={docFee}
                    onChange={(e) => setDocFee(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Spoken Languages (Comma separated)
                </label>
                <input
                  type="text"
                  value={docLanguages}
                  onChange={(e) => setDocLanguages(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              {/* Bio & Real-time AI Compliance Scan */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-semibold text-slate-700">
                    Doctor Bio & Professional Profile
                  </label>
                  <button
                    type="button"
                    onClick={handleScanDoctorBio}
                    disabled={scanningDocBio || !docBio.trim()}
                    className="text-[#0B5C4C] font-medium text-sm flex items-center gap-1 hover:underline"
                  >
                    <Sparkles strokeWidth={1.35} className="w-3.5 h-3.5" />
                    <span>
                      {scanningDocBio
                        ? "Scanning..."
                        : "Review profile wording"}
                    </span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  required
                  value={docBio}
                  onChange={(e) => setDocBio(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />

                {docBioScanResult && (
                  <div
                    className={`p-3.5 rounded-xl border text-sm space-y-1.5 ${
                      docBioScanResult.has_prohibited_superlatives
                        ? "bg-rose-50 border-rose-200 text-rose-900"
                        : "bg-emerald-50 border-emerald-200 text-emerald-900"
                    }`}
                  >
                    <div className="font-medium flex items-center gap-1.5">
                      {docBioScanResult.has_prohibited_superlatives ? (
                        <>
                          <AlertTriangle
                            strokeWidth={1.35}
                            className="w-4 h-4 text-rose-600"
                          />
                          <span>
                            Clause 6.1 Flagged: Prohibited Superlatives Found
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2
                            strokeWidth={1.35}
                            className="w-4 h-4 text-emerald-600"
                          />
                          <span>
                            Clause 6.1 Compliant (Zero Prohibited Claims)
                          </span>
                        </>
                      )}
                    </div>
                    {docBioScanResult.flagged_terms &&
                      docBioScanResult.flagged_terms.length > 0 && (
                        <div className="text-sm">
                          <strong>Prohibited Words:</strong>{" "}
                          {docBioScanResult.flagged_terms.join(", ")}
                        </div>
                      )}
                    {docBioScanResult.suggested_rewrite && (
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 text-sm text-slate-800">
                        <strong>Suggested Rewrite:</strong>{" "}
                        {docBioScanResult.suggested_rewrite}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDoctorModal(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingDoctor}
                  className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2 rounded-xl font-medium "
                >
                  {addingDoctor ? "Onboarding..." : "Confirm & Add Specialist"}
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}

      {/* MODAL 2: Edit Doctor Profile */}
      {editingDoctor && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Edit Specialist:"
          onClose={() => setEditingDoctor(null)}
          widthClass="max-w-md"
        >
          <div className="bg-white rounded-xl max-w-md w-full p-6  space-y-4 text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-medium text-base text-slate-900">
                Edit Specialist: {editingDoctor.full_name}
              </h3>
              <button
                onClick={() => setEditingDoctor(null)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDoctorEdit} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Teleconsult Fee (USD)
                </label>
                <input
                  type="number"
                  required
                  value={editFee}
                  onChange={(e) => setEditFee(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Years of Experience
                </label>
                <input
                  type="number"
                  required
                  value={editExp}
                  onChange={(e) => setEditExp(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Degrees & Qualifications
                </label>
                <input
                  type="text"
                  value={editQualifications}
                  onChange={(e) => setEditQualifications(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDoctor(null)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDoctorEdit}
                  className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2 rounded-xl font-medium "
                >
                  {savingDoctorEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}

      {/* MODAL 3: Submit Itemized Treatment Quote for quote request */}
      {selectedRfq && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Submit Itemized Surgical Quote (quote request:    )"
          busy={submittingQuote || autoDraftingQuote}
          onClose={() => {
            if (submittingQuote || autoDraftingQuote) return;
            setSelectedRfq(null);
            setAutoDraftRationale(null);
          }}
          widthClass="max-w-xl"
        >
          <div className="bg-white rounded-xl max-w-xl w-full p-6 sm:p-8  space-y-4 max-h-[90vh] overflow-y-auto text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Send strokeWidth={1.35} className="w-5 h-5 text-[#0B5C4C]" />
                <h3 className="font-medium text-base text-slate-900">
                  Submit Itemized Surgical Quote (quote request:{" "}
                  {selectedRfq.case?.case_number})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (submittingQuote || autoDraftingQuote) return;
                  setFeedback("");
                  setSelectedRfq(null);
                  setAutoDraftRationale(null);
                }}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 space-y-1 border-t border-slate-200/80">
              <span className="text-slate-400 block text-sm">Patient:</span>
              <strong className="text-slate-900">
                {(selectedRfq.case?.patient as any)?.full_name ||
                  "International Patient"}
              </strong>
              <p className="text-slate-600 text-sm">
                {selectedRfq.case?.condition_summary}
              </p>
            </div>

            <div className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-slate-200/80">
              <div>
                <div className="font-medium text-[#0B1F3A] text-sm flex items-center gap-1.5">
                  <Sparkles
                    strokeWidth={1.35}
                    className="w-3.5 h-3.5 text-[#0B5C4C]"
                  />
                  <span>Prepare a quote draft</span>
                </div>
                <p className="text-sm text-slate-600">
                  Pre-fill specialist, USD cost, stay days & exclusions from{" "}
                  {hospital.name} catalog.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoDraftQuote}
                disabled={autoDraftingQuote}
                className="bg-[#0B1F3A] hover:bg-[#1a2f4d] disabled:opacity-60 text-white px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition shrink-0 cursor-pointer"
              >
                <Sparkles
                  strokeWidth={1.35}
                  className={`w-3.5 h-3.5 text-emerald-400 ${autoDraftingQuote ? "animate-spin" : ""}`}
                />
                <span>
                  {autoDraftingQuote
                    ? "Preparing…"
                    : "Prepare from hospital catalogue"}
                </span>
              </button>
            </div>

            {autoDraftRationale && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-sm text-emerald-900 flex items-start gap-2">
                <CheckCircle2
                  strokeWidth={1.35}
                  className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                />
                <span>{autoDraftRationale}</span>
              </div>
            )}

            <form onSubmit={handleSubmitItemizedQuote} className="space-y-3.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Attending Specialist
                </label>
                <select
                  value={quoteDoctorId}
                  onChange={(e) => setQuoteDoctorId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.full_name} ({d.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Procedure / Treatment Plan Title
                </label>
                <input
                  type="text"
                  required
                  value={quoteProcedure}
                  onChange={(e) => setQuoteProcedure(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Total USD Package
                  </label>
                  <input
                    type="number"
                    required
                    value={quoteAmount}
                    onChange={(e) => setQuoteAmount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Inpatient Stay (Days)
                  </label>
                  <input
                    type="number"
                    required
                    value={quoteStayDays}
                    onChange={(e) => setQuoteStayDays(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    ICU Stay (Days)
                  </label>
                  <input
                    type="number"
                    required
                    value={quoteIcuDays}
                    onChange={(e) => setQuoteIcuDays(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Inclusions (Comma separated)
                </label>
                <textarea
                  rows={2}
                  required
                  value={quoteInclusions}
                  onChange={(e) => setQuoteInclusions(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Exclusions (Comma separated)
                </label>
                <textarea
                  rows={2}
                  required
                  value={quoteExclusions}
                  onChange={(e) => setQuoteExclusions(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div className="p-3 text-sm text-[#0B5C4C] border-t border-slate-200/80">
                ℹ️ Once submitted, the quote enters <strong>draft</strong>{" "}
                status for MedBridge clinical coordinator verification before
                release to the patient.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    !submittingQuote &&
                    !autoDraftingQuote &&
                    setSelectedRfq(null)
                  }
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2 rounded-xl font-medium "
                >
                  {submittingQuote
                    ? "Submitting..."
                    : "Submit Quote to Coordinator"}
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}

      {/* MODAL 4: Confirm Teleconsult Slot & Meeting Link */}
      {confirmingConsult && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Confirm Teleconsultation Slot"
          onClose={() => setConfirmingConsult(null)}
          widthClass="max-w-md"
        >
          <div className="bg-white rounded-xl max-w-md w-full p-6  space-y-4 text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-medium text-base text-slate-900">
                Confirm Teleconsultation Slot
              </h3>
              <button
                onClick={() => setConfirmingConsult(null)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmConsult} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Confirmed Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={confirmedSlot}
                  onChange={(e) => setConfirmedSlot(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Encrypted Video Meeting URL (Google Meet / Zoom)
                </label>
                <input
                  type="url"
                  required
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingConsult(null)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={confirmingSlot}
                  className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2 rounded-xl font-medium "
                >
                  {confirmingSlot
                    ? "Confirming..."
                    : "Confirm & Notify Patient"}
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}

      {/* MODAL 5: Submit Doctor Clinical Notes */}
      {notesConsult && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Record specialist opinion"
          onClose={() => setNotesConsult(null)}
          widthClass="max-w-lg"
        >
          <div className="bg-white rounded-xl max-w-lg w-full p-6  space-y-4 text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-medium text-base text-slate-900">
                Record specialist opinion
              </h3>
              <button
                onClick={() => setNotesConsult(null)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitClinicalNotes} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Clinical Findings, Treatment Recommendation & Travel
                  Suitability
                </label>
                <textarea
                  rows={6}
                  required
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none leading-relaxed"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNotesConsult(null)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingNotes}
                  className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2 rounded-xl font-medium "
                >
                  {submittingNotes
                    ? "Submitting..."
                    : "Deliver Opinion to Patient"}
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}

      {/* MODAL 6: Issue Official Visa Letter */}
      {issuingVisaCase && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Issue Hospital Visa Letter:"
          onClose={() => setIssuingVisaCase(null)}
          widthClass="max-w-md"
        >
          <div className="bg-white rounded-xl max-w-md w-full p-6  space-y-4 text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <FileCheck
                  strokeWidth={1.35}
                  className="w-5 h-5 text-[#0B5C4C]"
                />
                <h3 className="font-medium text-base text-slate-900">
                  Issue Hospital Visa Letter: {issuingVisaCase.case_number}
                </h3>
              </div>
              <button
                onClick={() => setIssuingVisaCase(null)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueVisaLetter} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Visa Reference Number
                </label>
                <input
                  type="text"
                  required
                  value={visaRefNo}
                  onChange={(e) => setVisaRefNo(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Authorized Hospital Signatory
                </label>
                <input
                  type="text"
                  required
                  value={visaSignatory}
                  onChange={(e) => setVisaSignatory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Official Visa Letterhead PDF URL
                </label>
                <input
                  type="url"
                  required
                  value={visaDocUrl}
                  onChange={(e) => setVisaDocUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIssuingVisaCase(null)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={issuingVisa}
                  className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2 rounded-xl font-medium "
                >
                  {issuingVisa ? "Issuing..." : "Issue & Send to Patient"}
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}

      {/* MODAL 7: Bed Capacity Update */}
      {editingHospital && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Update Bed Count"
          onClose={() => setEditingHospital(null)}
          widthClass="max-w-xl"
        >
          <div className="bg-white rounded-xl max-w-sm w-full p-6  space-y-4 text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-medium text-base text-slate-900">
                Update Bed Count
              </h3>
              <button
                onClick={() => setEditingHospital(null)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateBedCapacity} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Certified Inpatient Beds
                </label>
                <input
                  type="number"
                  required
                  value={newBedCount}
                  onChange={(e) => setNewBedCount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingHospital(null)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCapacity}
                  className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2 rounded-xl font-medium "
                >
                  {savingCapacity ? "Updating..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}
    </div>
  );
}
