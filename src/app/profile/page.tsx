'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  Building2,
  ShieldCheck,
  Mail,
  Phone,
  Globe2,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Settings,
  Users,
  Clock,
  Sparkles,
  Download,
  Trash2,
  ShieldAlert,
  FileCheck,
  Info,
} from 'lucide-react';
import { UserProfile } from '@/types/database';
import { CurrencySelector } from '@/components/currency-selector';

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAvailable, setIsAvailable] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/current-user')
      .then((res) => res.json())
      .then((data) => {
        if (data.profile) {
          setProfile(data.profile);
        } else {
          router.push('/login');
        }
      })
      .catch(() => router.push('/login'))
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/');
      router.refresh();
    } catch {
      router.push('/');
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/patient/export-data');
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medbridge_data_export_${profile?.id?.slice(0, 8) || 'export'}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export error:', err);
      alert('Failed to export patient data. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteRequest = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch('/api/patient/request-deletion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Patient requested account and health records erasure from profile' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setDeleteSuccess(data.message);
      setShowDeleteModal(false);
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to submit request');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8faf9] flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <Sparkles className="w-8 h-8 text-[#2f7b62] animate-spin mx-auto" />
          <p className="text-xs text-gray-500 font-semibold">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const isPatient = profile.role === 'patient';
  const isProvider = profile.role === 'provider_owner';
  const isStaff = ['coordinator', 'case_manager', 'compliance_reviewer', 'admin', 'local_partner'].includes(profile.role);

  return (
    <div className="bg-[#f8faf9] min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Profile Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-3xl bg-[#f0fdfa] border-2 border-emerald-100 text-[#2f7b62] flex items-center justify-center font-bold text-2xl shadow-xs flex-shrink-0">
              {profile.full_name?.charAt(0) || 'U'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-[#0f1b2d]">{profile.full_name}</h1>
                <span className="bg-[#f0fdfa] text-[#2f7b62] text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-[#2f7b62]/20 uppercase">
                  {profile.role.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">{profile.email}</p>
              <div className="flex items-center gap-3 pt-1 text-[11px] text-gray-400">
                <span>Country: <strong className="text-gray-700">{profile.country || 'International'}</strong></span>
                <span>·</span>
                <span>Language: <strong className="text-gray-700">{profile.preferred_language || 'English'}</strong></span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-100 hover:bg-rose-50 hover:text-rose-700 text-gray-700 rounded-xl text-xs font-bold transition flex-shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Dedicated Portal Quick Link */}
        <div className="bg-gradient-to-r from-[#0f1b2d] to-[#1e3455] text-white p-6 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
              Dedicated Workspace
            </span>
            <h3 className="text-base font-extrabold text-white">
              {isPatient
                ? 'Patient Care Journey & Quotes Portal'
                : isProvider
                ? 'Hospital Provider Management Desk'
                : isStaff
                ? 'Operations & Compliance Console'
                : 'Account Hub'}
            </h3>
            <p className="text-xs text-gray-300">
              Access active medical inquiries, visa status, hospital dispatches, and care coordination.
            </p>
          </div>

          <Link
            href={
              isPatient
                ? '/patient/cases'
                : isProvider
                ? '/provider'
                : profile.role === 'compliance_reviewer'
                ? '/compliance'
                : profile.role === 'local_partner'
                ? '/partner'
                : profile.role === 'admin'
                ? '/admin'
                : '/ops/copilot'
            }
            className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 flex-shrink-0 shadow"
          >
            <span>Open Dedicated Portal</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* ROLE SPECIFIC PANELS */}

        {/* Patient Panel */}
        {isPatient && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4">
              <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-[#2f7b62]" />
                <span>Medical Travel Preferences</span>
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Display Currency:</span>
                  <CurrencySelector />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Preferred Medical Hub:</span>
                  <span className="font-bold text-gray-900">Delhi NCR & Gurgaon</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-gray-500">Passport Nationality:</span>
                  <span className="font-bold text-gray-900">{profile.country || 'United Arab Emirates'}</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4">
              <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#2f7b62]" />
                <span>Family Co-Deciders (AUTH-4)</span>
              </h3>
              <p className="text-gray-500 text-[11px] leading-relaxed">
                Co-deciders have shared, authorized access to examine hospital quote breakdowns and discuss travel with coordinators.
              </p>
              <div className="bg-gray-50 p-3 rounded-2xl border border-gray-100 space-y-1">
                <div className="font-bold text-gray-800">Tariq Al-Mansoor (Spouse)</div>
                <div className="text-[11px] text-gray-500">tariq@gmail.com · Authorized Co-Decider</div>
              </div>
            </div>
          </div>
        )}

        {/* Provider Panel */}
        {isProvider && (
          <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4 text-xs">
            <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#2f7b62]" />
              <span>Hospital Desk Credentials & Verification</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-gray-50 p-3.5 rounded-2xl border">
                <span className="text-gray-400 block text-[10px]">Accreditation Status</span>
                <span className="font-bold text-emerald-700">JCI & NABH Vetted</span>
              </div>
              <div className="bg-gray-50 p-3.5 rounded-2xl border">
                <span className="text-gray-400 block text-[10px]">Medical Visa SLA</span>
                <span className="font-bold text-gray-900">&lt; 24h Invitation Guarantee</span>
              </div>
              <div className="bg-gray-50 p-3.5 rounded-2xl border">
                <span className="text-gray-400 block text-[10px]">Ethics Compliance</span>
                <span className="font-bold text-[#2f7b62]">IMC 2002 Compliant</span>
              </div>
            </div>
          </div>
        )}

        {/* Staff & Logistics Panel */}
        {isStaff && (
          <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4 text-xs">
            <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2f7b62]" />
              <span>Operational Status & Dispatch Settings</span>
            </h3>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border">
              <div>
                <span className="font-bold text-gray-900 block text-xs">Care Coordination Availability</span>
                <span className="text-gray-500 text-[11px]">When online, new inquiries and phone triage calls route to your desk.</span>
              </div>
              <button
                type="button"
                onClick={() => setIsAvailable(!isAvailable)}
                className={`px-4 py-2 rounded-xl font-bold text-xs transition ${
                  isAvailable
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                {isAvailable ? '● Online & Available' : '○ Away / Busy'}
              </button>
            </div>
          </div>
        )}

        {/* DPDP Act 2023 & HIPAA Data Privacy & Governance */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-xs space-y-5 text-xs">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2f7b62]" />
                <h3 className="font-extrabold text-sm text-[#0f1b2d]">
                  Patient Privacy & Data Protection (India DPDP Act 2023 & HIPAA)
                </h3>
              </div>
              <p className="text-[11px] text-gray-500 leading-relaxed max-w-2xl">
                As per the Digital Personal Data Protection Act 2023 and global healthcare privacy standards, you maintain sovereign control over your medical imaging, reports, identity documents, and communication logs.
              </p>
            </div>
            <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200 uppercase tracking-wide">
              Encrypted Vault
            </span>
          </div>

          {deleteSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div className="text-[11px] space-y-1">
                <p className="font-bold">Request Formally Registered</p>
                <p className="leading-relaxed">{deleteSuccess}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {/* Download Data */}
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <h4 className="font-bold text-gray-900 flex items-center gap-1.5">
                  <Download className="w-4 h-4 text-[#2f7b62]" />
                  <span>Download Health Record Dossier (JSON)</span>
                </h4>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  Export a complete cryptographic archive of your profile, active inquiries, hospital itemized quotes, teleconsultation records, and communication timeline.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportData}
                disabled={exporting}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white hover:bg-gray-100 text-gray-800 border border-gray-200 rounded-xl font-bold text-xs transition shadow-2xs disabled:opacity-50"
              >
                {exporting ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 animate-spin text-[#2f7b62]" />
                    <span>Preparing Dossier...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 text-[#2f7b62]" />
                    <span>Download Dossier</span>
                  </>
                )}
              </button>
            </div>

            {/* Request Erasure */}
            <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <h4 className="font-bold text-rose-900 flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4 text-rose-600" />
                  <span>Request Account & Medical Record Deletion</span>
                </h4>
                <p className="text-[11px] text-rose-700/80 leading-relaxed">
                  Exercise Section 12 Right to Erasure under the India DPDP Act 2023. Our Data Protection Officer initiates PII redaction and clinical archival within 48 hours.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-xl font-bold text-xs transition shadow-2xs"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                <span>Request Erasure</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-gray-200 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-black text-[#0f1b2d]">Confirm Data Erasure Request</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Under the <strong>Digital Personal Data Protection Act 2023</strong>, this will initiate the revocation of all consent, unlink family co-deciders, and queue your medical dossiers and chat history for compliance verification and permanent cryptographic deletion.
              </p>
            </div>

            {deleteError && (
              <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200 text-center">
                {deleteError}
              </p>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteRequest}
                disabled={deleting}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow"
              >
                {deleting ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <span>Confirm Erasure</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
