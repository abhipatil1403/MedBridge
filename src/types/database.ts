export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole =
  | "patient"
  | "coordinator"
  | "case_manager"
  | "compliance_reviewer"
  | "doctor"
  | "provider_owner"
  | "driver"
  | "local_partner"
  | "admin";

export type CaseStage =
  | "1_new_inquiry"
  | "2_qualification"
  | "3_options_shared"
  | "4_quote_requested"
  | "5_quote_sent"
  | "6_booking_confirmed"
  | "7_travel_planning"
  | "8_in_treatment"
  | "9_post_treatment_followup"
  | "10_closed";

export type CaseTier = "Free" | "Assisted" | "Concierge";
export type InquiryChannel =
  | "web_chatbot"
  | "quote_form"
  | "phone_copilot"
  | "whatsapp"
  | "email";

export interface Hospital {
  id: string;
  name: string;
  slug: string;
  city: string;
  country: string;
  accreditations: string[];
  bed_count: number | null;
  has_intl_patient_dept: boolean;
  procedures_count: number | null;
  summary: string | null;
  image_url: string | null;
  verification: string;
  is_claimed: boolean;
  is_sponsored: boolean;
  public_rating: number | null;
  public_review_count: number | null;
  source_url: string | null;
  source_tier: string | null;
  retrieved_at: string | null;
  compliance: string | null;
  created_at: string;
}

export interface Doctor {
  consultations_available?: boolean;
  professional_summary?: string | null;
  id: string;
  full_name: string;
  slug: string;
  specialty: string;
  sub_specialty: string | null;
  qualifications: string;
  years_of_experience: number | null;
  hospital_affiliation_name: string | null;
  primary_hospital_id: string | null;
  city: string;
  country: string;
  languages_spoken: string[];
  areas_of_expertise: string[];
  teleconsult_fee_usd: number | null;
  image_url: string | null;
  verification: string;
  is_claimed: boolean;
  is_sponsored: boolean;
  public_rating: number | null;
  public_review_count: number | null;
  source_url: string | null;
  source_tier: string | null;
  retrieved_at: string | null;
  compliance: string | null;
  created_at: string;
  hospital?: Hospital;
}

export interface CostEstimate {
  id: string;
  hospital_id: string;
  treatment_name: string;
  specialty_name: string;
  min_cost_usd: number;
  max_cost_usd: number;
  hospital_stay_days: number | null;
  inclusions: string[];
  exclusions: string[];
  is_estimate: boolean;
  source_url: string | null;
  source_tier: string | null;
  retrieved_at: string | null;
  compliance: string | null;
  created_at: string;
  hospital?: Hospital;
}

export interface UserProfile {
  country_code?: string | null;
  timezone?: string | null;
  preferred_currency?: string | null;
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  country: string | null;
  preferred_language: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  affiliated_hospital_id?: string | null;
  affiliated_doctor_id?: string | null;
  organization?: string | null;
}

export interface Case {
  id: string;
  case_number: string;
  patient_id: string;
  assigned_coordinator_id: string | null;
  assigned_case_manager_id: string | null;
  stage: CaseStage;
  tier:
    | "self_serve"
    | "assisted"
    | "concierge"
    | "Free"
    | "Assisted"
    | "Concierge";
  entry_channel: string;
  condition_summary: string;
  target_specialty: string;
  preferred_cities: string[];
  preferred_language: string;
  budget_min_usd: number | null;
  budget_max_usd: number | null;
  travel_timeline: string | null;
  urgency_level: "routine" | "urgent" | "critical";
  shortlisted_hospital_ids: string[];
  shortlisted_doctor_ids: string[];
  visa_invitation_status:
    | "not_requested"
    | "not_started"
    | "requested"
    | "issued"
    | "granted"
    | "rejected";
  emergency_flagged: boolean;
  passport_country?: string | null;
  companion_count?: number | null;
  arrival_flight_number?: string | null;
  arrival_datetime?: string | null;
  hotel_preference?: string | null;
  visa_letter_url?: string | null;
  payment_status?: string;
  amount_paid_usd?: number | null;
  invoice_number?: string | null;
  created_at: string;
  patient?: UserProfile;
  coordinator?: UserProfile;
  case_manager?: UserProfile;
}

export interface QuoteRequest {
  id: string;
  case_id: string;
  hospital_id: string;
  requested_by_coordinator_id?: string | null;
  clinical_notes_for_hospital: string;
  preferred_doctor_id?: string | null;
  status: "pending_hospital" | "submitted" | "quote_submitted" | "declined";
  created_at: string;
  updated_at: string;
  hospital?: Hospital;
  preferred_doctor?: Doctor;
  case?: Case;
}

export interface Teleconsultation {
  id: string;
  case_id: string;
  patient_id?: string | null;
  doctor_id: string;
  hospital_id?: string | null;
  consult_type: "video_consult" | "written_second_opinion";
  preferred_slot?: string | null;
  confirmed_slot?: string | null;
  meeting_link?: string | null;
  patient_questions?: string | null;
  doctor_summary_notes?: string | null;
  fee_usd?: number | null;
  status: "requested" | "confirmed" | "completed" | "cancelled";
  payment_status: "unpaid" | "paid" | "refunded";
  starts_at?: string | null;
  workflow_state?: string;
  timezone?: string;
  schedule_version?: number;
  invoice_number?: string | null;
  created_at: string;
  doctor?: Doctor;
  hospital?: Hospital;
  patient?: UserProfile;
  case?: Case;
}

export interface CaseMessage {
  id: string;
  case_id: string;
  sender_id: string | null;
  sender_type:
    | "patient"
    | "family"
    | "coordinator"
    | "case_manager"
    | "doctor"
    | "ai_assistant"
    | "ai_bot"
    | "system";
  channel: string;
  message_text: string;
  ai_model_version: string | null;
  emergency_triggered: boolean;
  clinical_refusal_triggered: boolean;
  created_at: string;
}

export interface Quote {
  is_verified: boolean;
  id: string;
  case_id: string;
  hospital_id: string;
  doctor_id: string | null;
  treatment_plan_summary: string;
  total_amount_usd: number;
  estimated_stay_days: number;
  inclusions: string[];
  exclusions: string[];
  valid_until: string;
  verified_by_coordinator_id: string | null;
  verified_at: string | null;
  status: "draft" | "pending_verification" | "sent" | "accepted" | "declined";
  created_at: string;
  hospital?: Hospital;
  doctor?: Doctor;
}

export interface LogisticsTask {
  id: string;
  case_id: string;
  partner_id: string | null;
  task_type:
    | "airport_pickup"
    | "interpreter"
    | "hotel_checkin"
    | "hotel_booking"
    | "hospital_transfer"
    | "pharmacy_delivery";
  patient_display_name: string;
  city: string;
  language_required: string | null;
  scheduled_at: string;
  pickup_or_venue_details: string;
  payout_amount_usd: number;
  status: "assigned" | "en_route" | "completed" | "delayed";
  created_at: string;
}

export interface ComplianceReview {
  id: string;
  entity_type: "doctor" | "hospital" | "quote";
  entity_id: string;
  review_reason: string;
  flagged_text: string;
  status: "pending" | "approved" | "reworded" | "rejected";
  reviewer_id: string | null;
  resolution_notes: string | null;
  reviewer_notes?: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface SourceRegistry {
  id: string;
  source_name: string;
  base_url: string;
  tier: string;
  tos_approved: boolean;
  scrape_frequency_hours: number;
  last_crawled_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Specialty {
  id: string;
  name: string;
  category: string;
  slug: string;
  description: string | null;
  icon_name: string | null;
  created_at: string;
}

export interface InAppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  link_url?: string | null;
  is_read: boolean;
  created_at: string;
}
