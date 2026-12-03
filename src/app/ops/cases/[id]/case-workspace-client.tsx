'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Case, Quote, CaseMessage, CaseStage, QuoteRequest } from '@/types/database';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Building2,
  Calendar,
  DollarSign,
  Plane,
  ShieldCheck,
  Send,
  User,
  Plus,
  ArrowRight,
  UserSquare2,
  Sparkles,
  Truck,
  HelpCircle,
  AlertTriangle,
  X,
  Upload,
  Download,
  CheckSquare,
  FileCheck,
  MapPin,
  ExternalLink,
  MessageCircle,
  Bot,
  Scale,
  RefreshCw,
} from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';
import { useRealtimeSync } from '@/hooks/use-realtime-sync';

const STAGES: { key: CaseStage; label: string }[] = [
  { key: '1_new_inquiry', label: '1. New Inquiry' },
  { key: '2_qualification', label: '2. Qualification' },
  { key: '3_options_shared', label: '3. Options Shared' },
  { key: '4_quote_requested', label: '4. Quote Requested' },
  { key: '5_quote_sent', label: '5. Quote Sent' },
  { key: '6_booking_confirmed', label: '6. Booking Confirmed' },
  { key: '7_travel_planning', label: '7. Travel Planning' },
  { key: '8_in_treatment', label: '8. In Treatment' },
  { key: '9_post_treatment_followup', label: '9. Post-Treatment Followup' },
  { key: '10_closed', label: '10. Closed' },
];

export function CaseWorkspaceClient({
  initialCase,
  initialQuotes,
  initialQuoteRequests = [],
  initialMessages,
  initialLogisticsTasks = [],
  initialDocuments = [],
  hospitals,
  doctors,
}: {
  initialCase: Case;
  initialQuotes: Quote[];
  initialQuoteRequests?: QuoteRequest[];
  initialMessages: CaseMessage[];
  initialLogisticsTasks?: any[];
  initialDocuments?: any[];
  hospitals: any[];
  doctors: any[];
}) {
  const [currentCase, setCurrentCase] = useState<Case>(initialCase);
  const [quotes, setQuotes] = useState<Quote[]>(initialQuotes);

  // Live Supabase Realtime synchronization across all case lifecycle events
  useRealtimeSync(['cases', 'quotes', 'quote_requests', 'teleconsultations', 'case_messages', 'logistics_tasks']);
  const [quoteRequests, setQuoteRequests] = useState<QuoteRequest[]>(initialQuoteRequests);
  const [messages, setMessages] = useState<CaseMessage[]>(initialMessages);
  const [logisticsTasks, setLogisticsTasks] = useState<any[]>(initialLogisticsTasks);
  const [documents, setDocuments] = useState<any[]>(initialDocuments);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Quote generator modal (Direct Quote)
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [selectedHospitalId, setSelectedHospitalId] = useState(hospitals[0]?.id || '');
  const [selectedDoctorId, setSelectedDoctorId] = useState(doctors[0]?.id || '');
  const [treatmentPlan, setTreatmentPlan] = useState('Coronary Artery Bypass Graft (CABG) with 7 Days Inpatient Care');
  const [quoteAmount, setQuoteAmount] = useState('5800');
  const [stayDays, setStayDays] = useState('7');
  const [submittingQuote, setSubmittingQuote] = useState(false);

  // RFQ Dispatch to Hospital IPD modal
  const [showRfqModal, setShowRfqModal] = useState(false);
  const [rfqHospitalId, setRfqHospitalId] = useState(hospitals[0]?.id || '');
  const [rfqDoctorId, setRfqDoctorId] = useState('');
  const [rfqClinicalNotes, setRfqClinicalNotes] = useState(
    `Patient presents with ${currentCase.condition_summary}. Requesting official itemized package estimate, surgeon recommendation, and estimated inpatient stay.`
  );
  const [dispatchingRfq, setDispatchingRfq] = useState(false);

  // Quote Verification Checklist Modal
  const [verifyingQuote, setVerifyingQuote] = useState<Quote | null>(null);
  const [chkInclusions, setChkInclusions] = useState(true);
  const [chkStay, setChkStay] = useState(true);
  const [chkPriceBenchmark, setChkPriceBenchmark] = useState(true);
  const [chkSpecialistReg, setChkSpecialistReg] = useState(true);
  const [verificationNotes, setVerificationNotes] = useState('Verified against MedBridge clinical guidelines and NABH hospital fee benchmarks.');
  const [submittingVerification, setSubmittingVerification] = useState(false);

  // Visa Request state
  const [requestingVisa, setRequestingVisa] = useState(false);

  // Next-Best-Questions state (OPSAI-3)
  const [generatingQuestions, setGeneratingQuestions] = useState(false);
  const [nextQuestions, setNextQuestions] = useState<any>(null);

  // Ground Partner Dispatcher state (1-Click AI Ground Partner Dispatch)
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [dispatchingPartner, setDispatchingPartner] = useState(false);
  const [partnerDispatched, setPartnerDispatched] = useState<any>(null);

  // WhatsApp Simulator state
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [waPhone, setWaPhone] = useState(
    (currentCase.patient as any)?.phone || '+254 712 345 678'
  );
  const [waSenderName, setWaSenderName] = useState(
    (currentCase.patient as any)?.full_name || 'International Patient'
  );
  const [waMessage, setWaMessage] = useState(
    'Hi Priya, we just received our Indian e-Medical Visa approval! Flight KQ-204 is confirmed for Nov 28.'
  );
  const [simulatingWa, setSimulatingWa] = useState(false);

  // Autonomous Case Orchestrator state (Step 1 -> 2 -> 3 Human-in-the-Loop Gate)
  const [orchestrating, setOrchestrating] = useState(false);
  const [orchestratorStep, setOrchestratorStep] = useState<string>('');
  const [showOrchestratorDrawer, setShowOrchestratorDrawer] = useState(false);
  const [orchestrationResult, setOrchestrationResult] = useState<any>(null);
  const [selectedRfqIndices, setSelectedRfqIndices] = useState<number[]>([0, 1, 2]);
  const [editableRfqNotes, setEditableRfqNotes] = useState<Record<number, string>>({});
  const [dispatchingAllRfqs, setDispatchingAllRfqs] = useState(false);

  // AI Quote Normalizer & Hidden-Cost Auditor state
  const [auditingQuotes, setAuditingQuotes] = useState(false);
  const [showAuditDrawer, setShowAuditDrawer] = useState(false);
  const [auditResult, setAuditResult] = useState<any>(null);
  const [editablePatientBrief, setEditablePatientBrief] = useState('');
  const [releasingBrief, setReleasingBrief] = useState(false);

  // Filter doctors by selected hospital if available
  const availableDoctorsForRfq = rfqHospitalId
    ? doctors.filter((d) => !d.primary_hospital_id || d.primary_hospital_id === rfqHospitalId)
    : doctors;

  const handleStageChange = async (newStage: CaseStage) => {
    setCurrentCase((prev) => ({ ...prev, stage: newStage }));
    try {
      await fetch('/api/cases/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: currentCase.id, stage: newStage }),
      });
    } catch {
      // Stage change tracked locally
    }
  };

  const handleVisaStatusChange = async (status: any) => {
    setCurrentCase((prev) => ({ ...prev, visa_invitation_status: status }));
  };

  // Dispatch RFQ to Hospital IPD
  const handleSendRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dispatchingRfq) return;
    setDispatchingRfq(true);

    try {
      const res = await fetch('/api/quote-requests/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: currentCase.id,
          hospitalId: rfqHospitalId,
          preferredDoctorId: rfqDoctorId || undefined,
          clinicalNotes: rfqClinicalNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to dispatch RFQ');
      }

      const hospObj = hospitals.find((h) => h.id === rfqHospitalId);
      const docObj = doctors.find((d) => d.id === rfqDoctorId);

      const newRfq: QuoteRequest = {
        id: data.quoteRequest?.id || `rfq-${Date.now()}`,
        case_id: currentCase.id,
        hospital_id: rfqHospitalId,
        requested_by_coordinator_id: currentCase.assigned_coordinator_id,
        clinical_notes_for_hospital: rfqClinicalNotes,
        preferred_doctor_id: rfqDoctorId || null,
        status: 'pending_hospital',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        hospital: hospObj,
        preferred_doctor: docObj,
      };

      setQuoteRequests((prev) => [newRfq, ...prev]);
      setCurrentCase((prev) => ({ ...prev, stage: '4_quote_requested' }));
      setShowRfqModal(false);
      alert(`Quote Request (RFQ) successfully dispatched to ${hospObj?.name || 'hospital'} IPD desk!`);
    } catch (err: any) {
      alert('Error dispatching RFQ: ' + err.message);
    } finally {
      setDispatchingRfq(false);
    }
  };

  // Verify and release draft quote to patient
  const handleVerifyQuote = async () => {
    if (!verifyingQuote || submittingVerification) return;
    if (!chkInclusions || !chkStay || !chkPriceBenchmark) {
      alert('Please check all critical clinical and pricing verification boxes before approving.');
      return;
    }

    setSubmittingVerification(true);
    try {
      const res = await fetch('/api/quotes/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId: verifyingQuote.id,
          verificationNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to verify quote');
      }

      setQuotes((prev) =>
        prev.map((q) => (q.id === verifyingQuote.id ? { ...q, status: 'sent', verified_at: new Date().toISOString() } : q))
      );
      setCurrentCase((prev) => ({ ...prev, stage: '5_quote_sent' }));
      setVerifyingQuote(null);
      alert('Hospital quote verified and released to patient! Patient can now review and accept in portal.');
    } catch (err: any) {
      alert('Verification error: ' + err.message);
    } finally {
      setSubmittingVerification(false);
    }
  };

  // Request Visa Invitation Letter from Hospital
  const handleRequestVisaLetter = async () => {
    if (requestingVisa) return;
    setRequestingVisa(true);
    try {
      const res = await fetch('/api/cases/request-visa-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: currentCase.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to request visa letter');

      setCurrentCase((prev) => ({ ...prev, visa_invitation_status: 'requested' }));
      alert('Medical Visa invitation letter requested from hospital! The hospital desk has been notified.');
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setRequestingVisa(false);
    }
  };

  // 1-Click AI Ground Partner Dispatch
  const handle1ClickDispatchLogistics = async () => {
    if (dispatchingPartner) return;
    setDispatchingPartner(true);
    try {
      const res = await fetch('/api/cases/dispatch-logistics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: currentCase.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to dispatch ground partner');

      if (data.tasks) {
        setLogisticsTasks(data.tasks);
      }
      setPartnerDispatched(data);
      alert('Ground partner successfully dispatched! Airport pickup & interpreter tasks created under DPDP privacy shield.');
    } catch (err: any) {
      alert('Dispatch error: ' + err.message);
    } finally {
      setDispatchingPartner(false);
    }
  };

  // Simulate Inbound WhatsApp Message
  const handleSimulateWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (simulatingWa || !waMessage.trim()) return;
    setSimulatingWa(true);
    try {
      const res = await fetch('/api/webhooks/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: waPhone,
          sender_name: waSenderName,
          message_text: waMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to simulate WhatsApp');

      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
      setShowWhatsAppModal(false);
      alert('Simulated inbound WhatsApp reply successfully delivered to case timeline!');
    } catch (err: any) {
      alert('WhatsApp simulation error: ' + err.message);
    } finally {
      setSimulatingWa(false);
    }
  };

  // Download document via signed URL
  const handleDownloadDoc = async (doc: any) => {
    if (doc.signedUrl) {
      window.open(doc.signedUrl, '_blank');
      return;
    }
    if (!doc.storage_path) {
      alert(`Simulated record: ${doc.file_name || doc.name}`);
      return;
    }
    setDownloadingDocId(doc.id || doc.name);
    try {
      const res = await fetch('/api/vault/signed-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storagePath: doc.storage_path }),
      });
      const data = await res.json();
      if (data.signedUrl) {
        window.open(data.signedUrl, '_blank');
      } else {
        alert('Could not generate signed download link: ' + (data.error || 'Check vault credentials'));
      }
    } catch (err: any) {
      alert('Error fetching signed download URL: ' + err.message);
    } finally {
      setDownloadingDocId(null);
    }
  };

  // Upload file to case-vault
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploadingDoc) return;

    setUploadingDoc(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('caseId', currentCase.id);
      formData.append('category', 'discharge_summary');
      formData.append('analyzeWithAi', 'true');

      const res = await fetch('/api/vault/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Upload failed');
      }

      if (data.document) {
        setDocuments((prev) => [{ ...data.document, signedUrl: data.signedUrl }, ...prev]);
      }
      alert(`File "${file.name}" uploaded to case-vault and AI structured!`);
    } catch (err: any) {
      alert('Upload error: ' + err.message);
    } finally {
      setUploadingDoc(false);
      e.target.value = '';
    }
  };

  // Generate Stage-Aware Next-Best-Questions (OPSAI-3)
  const handleFetchNextQuestions = async () => {
    setGeneratingQuestions(true);
    try {
      const res = await fetch('/api/ai/next-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage: currentCase.stage,
          condition_summary: currentCase.condition_summary,
          target_specialty: currentCase.target_specialty,
          current_notes: `Patient tier: ${currentCase.tier}. Destination: ${currentCase.preferred_cities?.join(', ')}.`,
        }),
      });
      const data = await res.json();
      setNextQuestions(data);
    } catch (e: any) {
      alert('Error fetching next questions: ' + e.message);
    } finally {
      setGeneratingQuestions(false);
    }
  };

  const handleCreateDirectQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingQuote) return;

    setSubmittingQuote(true);
    const hosp = hospitals.find((h) => h.id === selectedHospitalId);
    const doc = doctors.find((d) => d.id === selectedDoctorId);

    const newQuote: Quote = {
      id: `quote-${Date.now()}`,
      case_id: currentCase.id,
      hospital_id: selectedHospitalId,
      doctor_id: selectedDoctorId,
      treatment_plan_summary: treatmentPlan,
      total_amount_usd: parseFloat(quoteAmount) || 5000,
      estimated_stay_days: parseInt(stayDays, 10) || 5,
      inclusions: ['Modular OT Charges', 'Surgeon & Anesthesia Fees', `${stayDays} Days Stay`, 'Routine Consumables'],
      exclusions: ['Complications outside cardiac protocol', 'Specialty post-discharge drugs'],
      valid_until: '2026-12-31',
      verified_by_coordinator_id: currentCase.assigned_coordinator_id,
      verified_at: new Date().toISOString(),
      status: 'sent',
      created_at: new Date().toISOString(),
      hospital: hosp,
      doctor: doc,
    };

    setQuotes((prev) => [newQuote, ...prev]);
    setCurrentCase((prev) => ({ ...prev, stage: '5_quote_sent' }));
    setShowQuoteModal(false);
    setSubmittingQuote(false);

    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        case_id: currentCase.id,
        sender_id: currentCase.assigned_coordinator_id,
        sender_type: 'coordinator',
        channel: 'web_chatbot',
        message_text: `I have prepared and verified your formal hospital quote from ${hosp?.name || 'the hospital'}: $${newQuote.total_amount_usd.toLocaleString()} USD for ${treatmentPlan}. Please review and accept in your Patient Portal to initiate the Medical Visa invitation.`,
        ai_model_version: null,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
        created_at: new Date().toISOString(),
      },
    ]);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sendingMsg) return;

    setSendingMsg(true);
    setMessages((prev) => [
      ...prev,
      {
        id: `coord-msg-${Date.now()}`,
        case_id: currentCase.id,
        sender_id: currentCase.assigned_coordinator_id,
        sender_type: 'coordinator',
        channel: 'web_chatbot',
        message_text: newMessage,
        ai_model_version: null,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
        created_at: new Date().toISOString(),
      },
    ]);
    setNewMessage('');
    setSendingMsg(false);
  };

  // Autonomous Case Orchestrator: Step 1 & 2 (Clinical Synthesis + 3 Tailored RFQs)
  const handleRunAutonomousOrchestrator = async () => {
    if (orchestrating) return;
    setOrchestrating(true);
    setShowOrchestratorDrawer(true);
    setOrchestratorStep('Step 1: Reading uploaded clinical reports & intake notes...');

    const stepTimer = setTimeout(() => {
      setOrchestratorStep('Step 2: Matching top 3 JCI/NABH hospitals & drafting tailored RFQs...');
    }, 900);

    try {
      const res = await fetch('/api/ai/orchestrate-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: currentCase.id, action: 'synthesize' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to orchestrate case');

      setOrchestrationResult(data);
      const rfqs = data.staged_rfqs || [];
      setSelectedRfqIndices(rfqs.map((_: any, i: number) => i));
      const notesMap: Record<number, string> = {};
      rfqs.forEach((r: any, i: number) => {
        notesMap[i] = r.clinicalNotes || '';
      });
      setEditableRfqNotes(notesMap);
      setOrchestratorStep('Step 3: Human-in-the-Loop Gate Ready for Approval');
    } catch (err: any) {
      alert('Autonomous Orchestrator Error: ' + err.message);
      setShowOrchestratorDrawer(false);
    } finally {
      clearTimeout(stepTimer);
      setOrchestrating(false);
    }
  };

  // Autonomous Case Orchestrator: Step 3 (Approve & Dispatch All Selected RFQs)
  const handleApproveAndDispatchAllRfqs = async () => {
    if (!orchestrationResult?.staged_rfqs || dispatchingAllRfqs) return;
    const selected = orchestrationResult.staged_rfqs
      .map((rfq: any, idx: number) =>
        selectedRfqIndices.includes(idx)
          ? {
              hospitalId: rfq.hospitalId,
              preferredDoctorId: rfq.preferredDoctorId || null,
              clinicalNotes: editableRfqNotes[idx] || rfq.clinicalNotes,
            }
          : null
      )
      .filter(Boolean);

    if (selected.length === 0) {
      alert('Please select at least 1 hospital RFQ to dispatch.');
      return;
    }

    setDispatchingAllRfqs(true);
    try {
      const res = await fetch('/api/ai/orchestrate-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: currentCase.id,
          action: 'dispatch',
          selectedRfqs: selected,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Dispatch failed');

      if (data.quoteRequests) {
        setQuoteRequests((prev) => {
          const existingIds = new Set(data.quoteRequests.map((d: any) => d.id));
          return [...data.quoteRequests, ...prev.filter((p) => !existingIds.has(p.id))];
        });
      }
      setCurrentCase((prev) => ({ ...prev, stage: '4_quote_requested' }));
      setShowOrchestratorDrawer(false);
    } catch (err: any) {
      alert('Error dispatching RFQs: ' + err.message);
    } finally {
      setDispatchingAllRfqs(false);
    }
  };

  // AI Quote Normalizer & Hidden-Cost Auditor
  const handleRunQuoteAudit = async () => {
    if (auditingQuotes || quotes.length === 0) return;
    setAuditingQuotes(true);
    setShowAuditDrawer(true);
    try {
      const res = await fetch('/api/ai/audit-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: currentCase.id, action: 'audit' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Audit failed');
      setAuditResult(data);
      setEditablePatientBrief(data.patient_comparison_brief || '');
    } catch (err: any) {
      alert('Quote Audit Error: ' + err.message);
      setShowAuditDrawer(false);
    } finally {
      setAuditingQuotes(false);
    }
  };

  const handleReleaseComparisonBrief = async () => {
    if (releasingBrief) return;
    setReleasingBrief(true);
    try {
      const res = await fetch('/api/ai/audit-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: currentCase.id,
          action: 'release_brief',
          patientBrief: editablePatientBrief,
          quoteIds: quotes.map((q) => q.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Release failed');

      setQuotes((prev) =>
        prev.map((q) =>
          q.status === 'draft' || q.status === 'pending_verification'
            ? { ...q, status: 'sent', verified_at: new Date().toISOString() }
            : q
        )
      );
      setCurrentCase((prev) => ({ ...prev, stage: '5_quote_sent' }));
      setShowAuditDrawer(false);
    } catch (err: any) {
      alert('Error releasing comparison brief: ' + err.message);
    } finally {
      setReleasingBrief(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* TOP COMMAND STRIP: Case Status & Quick Actions */}
      <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#f0fdfa] text-[#2f7b62] flex items-center justify-center font-bold">
            <UserSquare2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-gray-900">
                {(currentCase.patient as any)?.full_name || 'International Patient'}
              </h2>
              <span className="bg-blue-50 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-200">
                Tier: {currentCase.tier}
              </span>
              <span className="bg-[#f0fdfa] text-[#2f7b62] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#2f7b62]/20">
                {currentCase.target_specialty}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Case Ref: <strong className="text-gray-800 font-mono">{currentCase.case_number}</strong> · Passport Country: <strong className="text-gray-700">{currentCase.passport_country || 'Kenya'}</strong> · Preferred City: <strong className="text-gray-700">{currentCase.preferred_cities?.join(', ') || 'Delhi NCR'}</strong>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRfqModal(true)}
            className="bg-[#2f7b62] hover:bg-[#266450] text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Dispatch RFQ to Hospital IPD</span>
          </button>

          <button
            type="button"
            onClick={() => setShowQuoteModal(true)}
            className="bg-white hover:bg-gray-50 border border-gray-300 text-gray-800 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5 text-[#2f7b62]" />
            <span>Direct Binding Quote</span>
          </button>

          <button
            type="button"
            onClick={handle1ClickDispatchLogistics}
            disabled={dispatchingPartner}
            className="bg-purple-600 hover:bg-purple-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>{dispatchingPartner ? 'Dispatching...' : '1-Click Ground Dispatch'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowWhatsAppModal(true)}
            className="bg-[#25D366] hover:bg-[#1ebd5a] text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Simulate WhatsApp Inbound</span>
          </button>
        </div>
      </div>

      {/* AUTONOMOUS CASE ORCHESTRATOR ACTION BAR */}
      <div className="bg-gradient-to-r from-[#0f1b2d] via-[#13253e] to-[#163344] rounded-3xl p-4 sm:p-5 border border-[#2f7b62]/40 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#2f7b62] flex items-center justify-center shrink-0 shadow">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold tracking-tight">
                Autonomous Case Orchestrator Agent
              </h3>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                Groq Multi-Step Workflow
              </span>
            </div>
            <p className="text-xs text-gray-300 mt-0.5">
              Synthesizes vault documents & intake notes, matches top 3 JCI/NABH hospitals, and stages tailored clinical RFQs behind a Human-in-the-Loop approval gate.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunAutonomousOrchestrator}
          disabled={orchestrating}
          className="bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-60 text-white px-5 py-2.5 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition shadow-lg shrink-0 cursor-pointer"
        >
          {orchestrating ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>{orchestrating ? 'Orchestrating Case...' : 'Run Autonomous Case Agent'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLUMN 1: Case Details & Journey Controls (4 Cols) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Clinical Case Profile */}
          <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                Clinical Summary
              </span>
              <span className="text-[11px] font-bold text-gray-400">
                Intake Engine
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-gray-700 bg-gray-50 p-3.5 rounded-xl border leading-relaxed">
                {currentCase.condition_summary}
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-gray-50 p-2.5 rounded-xl border">
                  <span className="text-gray-400 block text-[10px]">Target Specialty</span>
                  <span className="font-bold text-gray-800">{currentCase.target_specialty}</span>
                </div>
                <div className="bg-gray-50 p-2.5 rounded-xl border">
                  <span className="text-gray-400 block text-[10px]">Preferred Hub</span>
                  <span className="font-bold text-gray-800">{currentCase.preferred_cities?.join(', ') || 'Delhi'}</span>
                </div>
              </div>

              <div className="bg-gray-50 p-2.5 rounded-xl border flex items-center justify-between">
                <span className="text-gray-400 text-[11px]">Budget Target:</span>
                <PriceDisplay amount={currentCase.budget_min_usd || 4500} maxAmount={currentCase.budget_max_usd || 7500} className="font-bold text-gray-900" />
              </div>
            </div>
          </div>

          {/* 10-Stage Workflow Control */}
          <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm text-gray-900">Journey Stage Control</h4>
              <span className="text-[10px] text-gray-400">Active Stage</span>
            </div>
            <select
              value={currentCase.stage}
              onChange={(e) => handleStageChange(e.target.value as CaseStage)}
              className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-bold text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
            >
              {STAGES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>

            {/* Indian Medical Visa Section */}
            <div className="pt-3 border-t border-gray-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-700">e-Med Visa Invitation:</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  currentCase.visa_invitation_status === 'issued'
                    ? 'bg-emerald-100 text-emerald-800'
                    : currentCase.visa_invitation_status === 'requested'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-gray-100 text-gray-600'
                }`}>
                  {currentCase.visa_invitation_status?.replace('_', ' ')}
                </span>
              </div>

              {currentCase.visa_letter_url ? (
                <a
                  href={currentCase.visa_letter_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 p-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  <span>Download Issued Visa Letter</span>
                  <ExternalLink className="w-3.5 h-3.5 ml-1" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestVisaLetter}
                  disabled={requestingVisa || currentCase.visa_invitation_status === 'requested'}
                  className="w-full bg-[#f0fdfa] hover:bg-[#e0f7f2] border border-[#2f7b62]/30 text-[#2f7b62] p-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Plane className="w-4 h-4" />
                  <span>{requestingVisa ? 'Requesting...' : 'Request Visa Invitation from Hospital'}</span>
                </button>
              )}
            </div>

            {/* Patient Travel / Arrival Details */}
            <div className="pt-3 border-t border-gray-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-700">Patient Arrival Schedule</span>
                <span className="text-[10px] text-gray-400">Flight & Hotel</span>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-gray-400">Flight No:</span>
                  <strong className="text-gray-800">{currentCase.arrival_flight_number || 'AI-992 (DXB -> DEL)'}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Arrival Time:</span>
                  <strong className="text-gray-800">
                    {currentCase.arrival_datetime ? new Date(currentCase.arrival_datetime).toLocaleString() : 'Nov 28, 2026, 04:30 AM'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Companions:</span>
                  <strong className="text-gray-800">{currentCase.companion_count ?? 1} Attendant</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Hotel Preference:</span>
                  <strong className="text-gray-800 truncate max-w-[150px]">{currentCase.hotel_preference || 'Hospital Guest House'}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Real Document Vault & Fast Upload */}
          <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#2f7b62]" />
                <h4 className="font-extrabold text-sm text-gray-900">
                  Case Documents Vault ({documents.length})
                </h4>
              </div>
              <label className="bg-[#2f7b62] hover:bg-[#266450] text-white px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition shadow-2xs flex items-center gap-1">
                <Upload className="w-3 h-3" />
                <span>{uploadingDoc ? 'Uploading...' : 'Upload'}</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt"
                  disabled={uploadingDoc}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {documents.length > 0 ? (
                documents.map((d: any, idx: number) => (
                  <div
                    key={d.id || idx}
                    className="bg-gray-50 p-2.5 rounded-xl border border-gray-100 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-gray-900 truncate text-[11px]">{d.file_name || d.name}</p>
                      <span className="text-[9px] text-[#2f7b62] font-semibold uppercase">{d.doc_category || 'medical_record'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadDoc(d)}
                      disabled={downloadingDocId === (d.id || d.name)}
                      className="p-1.5 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 flex-shrink-0"
                      title="Download / View"
                    >
                      <Download className="w-3.5 h-3.5 text-[#2f7b62]" />
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-[11px] text-gray-400 italic text-center py-2">
                  No documents in vault.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* COLUMN 2: RFQs, Verified Quotes & Patient Chat (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Section 1: Dispatched Quote Requests (RFQs to Hospital IPD) */}
          <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#2f7b62]" />
                <h4 className="font-extrabold text-sm text-gray-900">
                  Hospital RFQ Dispatches ({quoteRequests.length})
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowRfqModal(true)}
                className="text-xs text-[#2f7b62] font-bold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New RFQ</span>
              </button>
            </div>

            {quoteRequests.length > 0 ? (
              <div className="space-y-2.5">
                {quoteRequests.map((rfq) => (
                  <div key={rfq.id} className="bg-gray-50 p-3.5 rounded-2xl border border-gray-200 space-y-2 text-xs">
                    <div className="flex items-start justify-between">
                      <div>
                        <h5 className="font-bold text-gray-900">{rfq.hospital?.name || 'Accredited Hospital'}</h5>
                        <p className="text-gray-500 text-[11px]">
                          Specialist: {rfq.preferred_doctor?.full_name || 'Hospital IPD Chief'}
                        </p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        rfq.status === 'quote_submitted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : rfq.status === 'declined'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {rfq.status === 'quote_submitted' ? '✓ Quote Received' : '⏳ Awaiting IPD Quote'}
                      </span>
                    </div>
                    {rfq.clinical_notes_for_hospital && (
                      <p className="text-[11px] text-gray-600 bg-white p-2 rounded-xl border border-gray-100 line-clamp-2">
                        {rfq.clinical_notes_for_hospital}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-xs text-gray-500">
                No RFQs dispatched yet. Click <strong>"Dispatch RFQ to Hospital IPD"</strong> above to send clinical summary to BLK-Max or Medanta.
              </div>
            )}
          </div>

          {/* Section 2: Hospital Quotes & Human Verification Flow */}
          <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-[#2f7b62]" />
                <h4 className="font-extrabold text-sm text-gray-900">Hospital Quotes ({quotes.length})</h4>
              </div>
              <div className="flex items-center gap-2">
                {quotes.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRunQuoteAudit}
                    disabled={auditingQuotes}
                    className="bg-[#0f1b2d] hover:bg-[#1c2f4d] text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                  >
                    {auditingQuotes ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Scale className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    <span>Audit & Compare Quotes with AI</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowQuoteModal(true)}
                  className="bg-[#2f7b62] hover:bg-[#266450] text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 shadow-2xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Quote</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {quotes.map((q) => {
                const isDraft = q.status === 'draft';
                const isSent = q.status === 'sent';
                const isAccepted = q.status === 'accepted';

                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded-2xl border space-y-2 text-xs transition ${
                      isDraft
                        ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-200'
                        : isAccepted
                        ? 'bg-emerald-50/70 border-emerald-300'
                        : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="font-bold text-gray-900">{q.treatment_plan_summary}</h5>
                          {isDraft && (
                            <span className="bg-amber-200 text-amber-900 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                              Draft from Hospital
                            </span>
                          )}
                          {isAccepted && (
                            <span className="bg-emerald-200 text-emerald-900 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                              Accepted by Patient
                            </span>
                          )}
                        </div>
                        <p className="text-gray-500 text-[11px] mt-0.5">
                          {q.hospital?.name || 'Accredited Hospital'} · Doctor: {q.doctor?.full_name || 'Department Specialist'}
                        </p>
                      </div>
                      <PriceDisplay amount={q.total_amount_usd} className="font-black text-[#2f7b62] text-sm" />
                    </div>

                    <div className="text-[10px] text-gray-500 flex items-center justify-between">
                      <span>Stay: {q.estimated_stay_days} days · Status: <strong className="uppercase text-gray-700">{q.status}</strong></span>
                      {q.verified_at && <span className="text-emerald-700 font-semibold">✓ Human Verified</span>}
                    </div>

                    {/* If draft, display Human Verification CTA */}
                    {isDraft && (
                      <div className="pt-2 border-t border-amber-200 flex items-center justify-between">
                        <span className="text-[11px] text-amber-800 font-semibold">
                          ⚠️ Requires coordinator checklist review before patient can view.
                        </span>
                        <button
                          type="button"
                          onClick={() => setVerifyingQuote(q)}
                          className="bg-[#2f7b62] hover:bg-[#266450] text-white px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 shadow-xs"
                        >
                          <CheckSquare className="w-3.5 h-3.5" />
                          <span>Verify & Release to Patient</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Ground Logistics Tasks Display */}
          {logisticsTasks.length > 0 && (
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-purple-600" />
                  <h4 className="font-extrabold text-sm text-gray-900">
                    Active Ground Logistics ({logisticsTasks.length})
                  </h4>
                </div>
                <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  DPDP Shielded
                </span>
              </div>

              <div className="space-y-2">
                {logisticsTasks.map((task: any) => (
                  <div key={task.id} className="bg-purple-50/50 p-3.5 rounded-2xl border border-purple-200 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-purple-900 capitalize">{task.task_type?.replace('_', ' ')}</span>
                      <span className="bg-white text-purple-800 border border-purple-200 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">
                        {task.status}
                      </span>
                    </div>
                    <p className="text-gray-700 text-[11px] font-medium">{task.pickup_or_venue_details}</p>
                    <div className="text-[10px] text-gray-500 flex justify-between pt-1">
                      <span>Scheduled: {new Date(task.scheduled_at).toLocaleDateString()}</span>
                      <span>Assigned Partner: Delhi Mobility Partner</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: Messaging Box */}
          <div className="bg-white rounded-3xl border border-gray-200 shadow-xs flex flex-col h-[350px] overflow-hidden">
            <div className="p-3.5 bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-800 flex items-center justify-between">
              <span>Encrypted Patient Conversation</span>
              <span className="text-[10px] text-gray-400 font-normal">Real-Time Chat</span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 text-xs bg-[#f8faf9]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                    m.sender_type === 'coordinator'
                      ? 'bg-[#2f7b62] text-white ml-auto rounded-tr-none'
                      : 'bg-white text-gray-800 border shadow-2xs rounded-tl-none'
                  }`}
                >
                  <div className="text-[10px] opacity-75 font-semibold mb-0.5">
                    {m.sender_type === 'coordinator' ? 'You (Coordinator)' : 'Patient / Family'}
                  </div>
                  {m.message_text}
                </div>
              ))}
            </div>
            <form onSubmit={handleSendMessage} className="p-2.5 bg-white border-t border-gray-200 flex items-center gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Send guidance or updates to patient..."
                className="flex-1 bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingMsg || !newMessage.trim()}
                className="bg-[#2f7b62] text-white p-2 rounded-xl"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* COLUMN 3: Stage-Aware AI Copilot & Next-Best-Questions (3 Cols) */}
        <div className="lg:col-span-3 space-y-5">
          <div className="bg-gradient-to-br from-[#0f1b2d] to-[#1e3455] rounded-3xl p-5 text-white shadow-sm space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                <Sparkles className="w-4 h-4" />
                <span>Ops Clinical Copilot (OPSAI-3)</span>
              </div>
              <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full font-mono">
                Fast 20B
              </span>
            </div>

            <p className="text-gray-300 text-[11px] leading-relaxed">
              Generate stage-aware Next-Best-Questions to ask the patient during phone or WhatsApp calls to collect missing records without back-and-forth.
            </p>

            <button
              type="button"
              onClick={handleFetchNextQuestions}
              disabled={generatingQuestions}
              className="w-full bg-[#2f7b62] hover:bg-[#266450] text-white py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition shadow"
            >
              {generatingQuestions ? 'Synthesizing...' : 'Generate Next-Best-Questions'}
              <Sparkles className="w-3.5 h-3.5" />
            </button>

            {nextQuestions && (
              <div className="space-y-3 pt-2 border-t border-white/10">
                <div className="space-y-1.5">
                  <span className="font-bold text-emerald-300 text-[11px] block">
                    Questions to Ask Patient:
                  </span>
                  <ul className="space-y-1.5 text-gray-200 pl-4 list-disc text-[11px]">
                    {nextQuestions.next_best_questions?.map((q: string, i: number) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>

                {nextQuestions.missing_clinical_checklist && (
                  <div className="space-y-1 pt-1 border-t border-white/10">
                    <span className="font-bold text-amber-300 text-[11px] block">
                      Missing Clinical Checklist:
                    </span>
                    <ul className="space-y-1 text-gray-300 pl-4 list-disc text-[11px]">
                      {nextQuestions.missing_clinical_checklist.map((c: string, i: number) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL 1: RFQ Dispatch to Hospital IPD */}
      {showRfqModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#2f7b62]" />
                <h3 className="font-extrabold text-base text-gray-900">Send RFQ to Hospital IPD Desk</h3>
              </div>
              <button onClick={() => setShowRfqModal(false)} className="text-gray-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendRfq} className="space-y-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Target Accredited Hospital</label>
                <select
                  value={rfqHospitalId}
                  onChange={(e) => setRfqHospitalId(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                >
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Preferred Specialist (Optional)</label>
                <select
                  value={rfqDoctorId}
                  onChange={(e) => setRfqDoctorId(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                >
                  <option value="">Any Senior Specialist in {currentCase.target_specialty}</option>
                  {availableDoctorsForRfq.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.full_name} ({d.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Clinical Instructions & Notes for Hospital IPD</label>
                <textarea
                  rows={4}
                  required
                  value={rfqClinicalNotes}
                  onChange={(e) => setRfqClinicalNotes(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>

              <div className="bg-[#f0fdfa] p-3 rounded-xl border border-[#2f7b62]/20 text-[11px] text-[#2f7b62]">
                ℹ️ Once dispatched, the hospital IPD desk will receive this inquiry in their Provider Portal to submit an itemized surgical quote.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRfqModal(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={dispatchingRfq}
                  className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2 rounded-xl font-bold shadow"
                >
                  {dispatchingRfq ? 'Dispatching...' : 'Send RFQ to Hospital IPD'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Human Verification Checklist Modal for Draft Quotes */}
      {verifyingQuote && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-[#2f7b62]" />
                <h3 className="font-extrabold text-base text-gray-900">
                  Coordinator Verification Checklist
                </h3>
              </div>
              <button onClick={() => setVerifyingQuote(null)} className="text-gray-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-2xl border space-y-1">
              <div className="font-bold text-gray-900 text-sm">{verifyingQuote.treatment_plan_summary}</div>
              <div className="text-gray-600">
                Hospital: <strong>{verifyingQuote.hospital?.name || 'Hospital'}</strong> · Stay: {verifyingQuote.estimated_stay_days} days
              </div>
              <div className="font-bold text-[#2f7b62] text-sm pt-0.5">
                Amount: ${verifyingQuote.total_amount_usd.toLocaleString()} USD
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="font-bold text-gray-800 block text-xs">Clinical Verification Requirements:</span>

              <label className="flex items-start gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chkInclusions}
                  onChange={(e) => setChkInclusions(e.target.checked)}
                  className="mt-0.5 accent-[#2f7b62] w-4 h-4"
                />
                <span className="text-gray-800">
                  <strong>Inclusions match diagnosis:</strong> Surgeon fees, OT charges, routine medications, and pre-op diagnostics are explicitly accounted for.
                </span>
              </label>

              <label className="flex items-start gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chkStay}
                  onChange={(e) => setChkStay(e.target.checked)}
                  className="mt-0.5 accent-[#2f7b62] w-4 h-4"
                />
                <span className="text-gray-800">
                  <strong>Inpatient stay validated:</strong> {verifyingQuote.estimated_stay_days} days is clinically sufficient for post-op monitoring before flight clearance.
                </span>
              </label>

              <label className="flex items-start gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chkPriceBenchmark}
                  onChange={(e) => setChkPriceBenchmark(e.target.checked)}
                  className="mt-0.5 accent-[#2f7b62] w-4 h-4"
                />
                <span className="text-gray-800">
                  <strong>Fair Price Benchmark:</strong> Package price conforms to regional standard without hidden patient surcharges.
                </span>
              </label>

              <label className="flex items-start gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chkSpecialistReg}
                  onChange={(e) => setChkSpecialistReg(e.target.checked)}
                  className="mt-0.5 accent-[#2f7b62] w-4 h-4"
                />
                <span className="text-gray-800">
                  <strong>Specialist credentials active:</strong> Lead surgeon is verified on the State Medical Council registry.
                </span>
              </label>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Coordinator Verification Notes</label>
              <textarea
                rows={2}
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVerifyingQuote(null)}
                className="px-4 py-2 border rounded-xl text-gray-600 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleVerifyQuote}
                disabled={submittingVerification}
                className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2 rounded-xl font-bold shadow"
              >
                {submittingVerification ? 'Releasing...' : 'Approve & Release to Patient'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Direct Quote Builder */}
      {showQuoteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-base text-gray-900">Prepare Human-Verified Binding Quote</h3>
              <button onClick={() => setShowQuoteModal(false)} className="text-gray-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDirectQuote} className="space-y-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Hospital</label>
                <select
                  value={selectedHospitalId}
                  onChange={(e) => setSelectedHospitalId(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                >
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Treatment / Procedure Plan</label>
                <input
                  type="text"
                  required
                  value={treatmentPlan}
                  onChange={(e) => setTreatmentPlan(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Total USD Package</label>
                  <input
                    type="number"
                    required
                    value={quoteAmount}
                    onChange={(e) => setQuoteAmount(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Hospital Stay (Days)</label>
                  <input
                    type="number"
                    required
                    value={stayDays}
                    onChange={(e) => setStayDays(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuoteModal(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="bg-[#2f7b62] text-white px-5 py-2 rounded-xl font-bold shadow"
                >
                  Deliver Quote to Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Simulate Incoming WhatsApp Message */}
      {showWhatsAppModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-xs animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#25D366]/10 text-[#25D366] flex items-center justify-center font-bold">
                  <MessageCircle className="w-5 h-5 text-[#25D366]" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-gray-900">
                    Simulate Inbound WhatsApp Webhook
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Demonstrate omnichannel message ingestion, deduplication (CASE-7) & emergency screener
                  </p>
                </div>
              </div>
              <button onClick={() => setShowWhatsAppModal(false)} className="text-gray-400 p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Templates */}
            <div className="space-y-1.5">
              <span className="font-bold text-gray-600 text-[11px] block">Quick Template Replies:</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setWaMessage('Hi Priya, our e-Medical Visa is approved! Flight KQ-204 arrives at Delhi T3 on Nov 28 at 4:30 AM.')}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition cursor-pointer"
                >
                  ✈️ Visa Approved & Flight Info
                </button>
                <button
                  type="button"
                  onClick={() => setWaMessage('Can you please ask Dr. Rajesh if my husband needs to stop aspirin before our flight to Delhi?')}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition cursor-pointer"
                >
                  💊 Clinical Medication Query
                </button>
                <button
                  type="button"
                  onClick={() => setWaMessage('Emergency: Patient experiencing sudden severe chest tightness and shortness of breath while packing.')}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer"
                >
                  🚨 Emergency Screener Test
                </button>
              </div>
            </div>

            <form onSubmit={handleSimulateWhatsApp} className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Sender Name</label>
                  <input
                    type="text"
                    required
                    value={waSenderName}
                    onChange={(e) => setWaSenderName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#25D366] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Phone Number (E.164)</label>
                  <input
                    type="text"
                    required
                    value={waPhone}
                    onChange={(e) => setWaPhone(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#25D366] focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">WhatsApp Message Body</label>
                <textarea
                  rows={3}
                  required
                  value={waMessage}
                  onChange={(e) => setWaMessage(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#25D366] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowWhatsAppModal(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={simulatingWa}
                  className="bg-[#25D366] hover:bg-[#1ebd5a] text-white px-5 py-2 rounded-xl font-bold flex items-center gap-1.5 shadow transition cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{simulatingWa ? 'Delivering...' : 'Fire Inbound WhatsApp'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DRAWER / MODAL 5: Autonomous Case Orchestrator Human-in-the-Loop Gate */}
      {showOrchestratorDrawer && (
        <div className="fixed inset-0 z-50 bg-black/60 flex justify-end backdrop-blur-xs">
          <div className="bg-white w-full max-w-2xl h-full overflow-y-auto p-6 shadow-2xl flex flex-col justify-between space-y-5 text-xs">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-[#0f1b2d]">
                      Autonomous Case Orchestrator · {currentCase.case_number}
                    </h3>
                    <p className="text-[11px] text-[#2f7b62] font-semibold">{orchestratorStep}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOrchestratorDrawer(false)}
                  className="text-gray-400 hover:text-gray-700 p-1.5 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {orchestrating ? (
                <div className="py-16 text-center space-y-3">
                  <RefreshCw className="w-10 h-10 text-[#2f7b62] animate-spin mx-auto" />
                  <p className="font-bold text-sm text-[#0f1b2d]">{orchestratorStep}</p>
                  <p className="text-gray-500 max-w-md mx-auto">
                    Groq Reasoning Agent is synthesizing medical records, matching accredited JCI/NABH centers, and drafting personalized clinical RFQs...
                  </p>
                </div>
              ) : orchestrationResult ? (
                <div className="space-y-5">
                  {/* Step 1: Clinical & Document Synthesis */}
                  <div className="bg-[#f0fdfa] border border-[#2f7b62]/30 rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-[#2f7b62] uppercase tracking-wider">
                        Step 1 · Clinical & Document Synthesis ({orchestrationResult.documents_count || 0} Vault Files)
                      </span>
                      <span className="bg-white border border-[#2f7b62]/20 text-[#0f1b2d] px-2.5 py-0.5 rounded-full font-bold text-[10px]">
                        {orchestrationResult.recommended_procedure}
                      </span>
                    </div>
                    <p className="text-gray-800 leading-relaxed">{orchestrationResult.clinical_synthesis}</p>

                    {orchestrationResult.missing_records?.length > 0 && (
                      <div className="pt-2 border-t border-[#2f7b62]/15">
                        <span className="text-[10px] font-bold uppercase text-amber-800 block mb-1">
                          Suggested Follow-up Checklist:
                        </span>
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-gray-700">
                          {orchestrationResult.missing_records.map((rec: string, rIdx: number) => (
                            <li key={rIdx}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Step 2 & 3: Staged RFQs (Editable Human Review Gate) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-[#0f1b2d] uppercase tracking-wider">
                        Step 2 & 3 · Review & Approve Top 3 Staged RFQs
                      </span>
                      <span className="text-[11px] text-gray-500">
                        {selectedRfqIndices.length} of {orchestrationResult.staged_rfqs?.length || 0} selected
                      </span>
                    </div>

                    {(orchestrationResult.staged_rfqs || []).map((rfq: any, idx: number) => {
                      const isSelected = selectedRfqIndices.includes(idx);
                      return (
                        <div
                          key={rfq.hospitalId || idx}
                          className={`rounded-2xl border p-4 space-y-2.5 transition ${
                            isSelected
                              ? 'border-[#2f7b62] bg-white shadow-xs'
                              : 'border-gray-200 bg-gray-50 opacity-65'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <label className="flex items-start gap-2.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedRfqIndices((prev) => [...prev, idx]);
                                  } else {
                                    setSelectedRfqIndices((prev) => prev.filter((i) => i !== idx));
                                  }
                                }}
                                className="mt-0.5 rounded text-[#2f7b62] focus:ring-[#2f7b62]"
                              />
                              <div>
                                <div className="font-extrabold text-sm text-[#0f1b2d]">
                                  {rfq.hospitalName}
                                </div>
                                <div className="text-[11px] text-gray-500">
                                  {rfq.city} · {rfq.accreditations?.join('/')} ·{' '}
                                  {rfq.preferredDoctorName ? `Specialist: ${rfq.preferredDoctorName}` : 'Department Chief'}
                                </div>
                              </div>
                            </label>

                            <div className="text-right shrink-0">
                              <PriceDisplay
                                amountUsd={rfq.minCostUsd}
                                maxAmountUsd={rfq.maxCostUsd}
                                size="xs"
                                className="text-[#2f7b62]"
                              />
                              <div className="text-[10px] text-gray-400">{rfq.matchedPackage}</div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                              Tailored Clinical RFQ Brief (Editable before dispatch):
                            </label>
                            <textarea
                              rows={3}
                              value={editableRfqNotes[idx] ?? rfq.clinicalNotes}
                              onChange={(e) =>
                                setEditableRfqNotes((prev) => ({ ...prev, [idx]: e.target.value }))
                              }
                              className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-[11px] text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>

            {orchestrationResult && !orchestrating && (
              <div className="pt-4 border-t border-gray-200 flex items-center justify-between gap-3 sticky bottom-0 bg-white">
                <span className="text-[11px] text-gray-500">
                  Human-in-the-Loop Gate: Dispatch updates <code className="font-mono">quote_requests</code> & notifies Hospital IPD live.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowOrchestratorDrawer(false)}
                    className="px-4 py-2 border border-gray-300 rounded-xl font-semibold text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApproveAndDispatchAllRfqs}
                    disabled={dispatchingAllRfqs || selectedRfqIndices.length === 0}
                    className="bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-50 text-white px-5 py-2.5 rounded-xl font-extrabold flex items-center gap-1.5 shadow cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {dispatchingAllRfqs
                        ? 'Dispatching...'
                        : `Approve & Dispatch All ${selectedRfqIndices.length} RFQs`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* DRAWER / MODAL 6: AI Quote Normalizer & Hidden-Cost Auditor */}
      {showAuditDrawer && (
        <div className="fixed inset-0 z-50 bg-black/60 flex justify-end backdrop-blur-xs">
          <div className="bg-white w-full max-w-3xl h-full overflow-y-auto p-6 shadow-2xl flex flex-col justify-between space-y-5 text-xs">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0f1b2d] text-emerald-400 flex items-center justify-center">
                    <Scale className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-[#0f1b2d]">
                      AI Quote Normalizer & Hidden-Cost Auditor
                    </h3>
                    <p className="text-[11px] text-gray-500">
                      Side-by-side quote normalization, hidden exclusion risk alerts & patient-ready comparison brief.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuditDrawer(false)}
                  className="text-gray-400 hover:text-gray-700 p-1.5 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {auditingQuotes ? (
                <div className="py-16 text-center space-y-3">
                  <RefreshCw className="w-10 h-10 text-[#2f7b62] animate-spin mx-auto" />
                  <p className="font-bold text-sm text-[#0f1b2d]">Auditing Hospital Proposals...</p>
                  <p className="text-gray-500 max-w-md mx-auto">
                    Comparing package amounts against clinical benchmarks and scanning exclusions for hidden implant, ICU, or pharmacy costs...
                  </p>
                </div>
              ) : auditResult ? (
                <div className="space-y-5">
                  <div className="bg-[#f0fdfa] border border-[#2f7b62]/30 rounded-2xl p-4 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#2f7b62]">
                      Executive Audit Findings
                    </span>
                    <p className="text-gray-800 leading-relaxed font-medium">
                      {auditResult.overall_findings}
                    </p>
                  </div>

                  {/* Normalized Quote Comparison Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {(auditResult.normalized_quotes || []).map((nq: any, idx: number) => (
                      <div
                        key={nq.quote_id || idx}
                        className="rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2 pb-2 border-b border-gray-100">
                          <div>
                            <h4 className="font-extrabold text-sm text-[#0f1b2d]">{nq.hospital_name}</h4>
                            <p className="text-[11px] text-gray-500">
                              {nq.doctor_name} · {nq.stay_days}d Stay
                            </p>
                          </div>
                          <div className="text-right">
                            <PriceDisplay amountUsd={nq.total_amount_usd} size="sm" className="text-[#2f7b62]" />
                            <div className="text-[10px] font-bold text-emerald-700">
                              Transparency: {nq.transparency_score || 85}/100
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px]">
                          <span className="bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-full font-bold">
                            {nq.benchmark_status || 'Within Benchmark'}
                          </span>
                        </div>

                        {/* Hidden Exclusions Warnings */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase text-amber-800 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                            <span>Hidden Exclusion Risks ({nq.hidden_exclusions_warnings?.length || 0})</span>
                          </span>
                          {nq.hidden_exclusions_warnings?.length > 0 ? (
                            <div className="space-y-1.5">
                              {nq.hidden_exclusions_warnings.map((w: any, wIdx: number) => (
                                <div
                                  key={wIdx}
                                  className={`p-2 rounded-xl border text-[11px] ${
                                    w.severity === 'high'
                                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                                      : 'bg-amber-50 border-amber-200 text-amber-900'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 font-bold">
                                    <span>{w.item}</span>
                                    <span className="uppercase text-[9px] px-1.5 py-0.2 rounded bg-white/80">
                                      {w.severity} risk
                                    </span>
                                  </div>
                                  <p className="text-[10px] opacity-85 mt-0.5">{w.note}</p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-emerald-700 font-medium">
                              No major hidden exclusions flagged.
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Unbiased Patient-Ready Comparison Brief */}
                  <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-[#0f1b2d]">
                        Patient-Ready Comparison Brief (IMC Neutrality Checked)
                      </span>
                      <span className="text-[10px] text-gray-400">Editable before release</span>
                    </div>
                    <textarea
                      rows={4}
                      value={editablePatientBrief}
                      onChange={(e) => setEditablePatientBrief(e.target.value)}
                      className="w-full bg-white border border-gray-300 rounded-xl p-3 text-xs text-gray-800 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none leading-relaxed"
                    />
                  </div>
                </div>
              ) : null}
            </div>

            {auditResult && !auditingQuotes && (
              <div className="pt-4 border-t border-gray-200 flex items-center justify-between gap-3 sticky bottom-0 bg-white">
                <span className="text-[11px] text-gray-500">
                  Verifies all draft quotes, advances case to Quote Sent, and delivers brief to Patient Portal.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAuditDrawer(false)}
                    className="px-4 py-2 border border-gray-300 rounded-xl font-semibold text-gray-700"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={handleReleaseComparisonBrief}
                    disabled={releasingBrief}
                    className="bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-50 text-white px-5 py-2.5 rounded-xl font-extrabold flex items-center gap-1.5 shadow cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{releasingBrief ? 'Releasing...' : 'Verify & Release Brief to Patient'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
