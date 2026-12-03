'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Stethoscope,
  User,
  Building2,
  Truck,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Lock,
  Mail,
  Phone,
  Globe2,
} from 'lucide-react';
import { UserRole } from '@/types/database';

export default function SignUpPage() {
  const [selectedRole, setSelectedRole] = useState<UserRole>('patient');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('United Arab Emirates');
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [treatmentInterest, setTreatmentInterest] = useState('Cardiology');

  // Provider specific
  const [institutionName, setInstitutionName] = useState('');
  const [accreditationId, setAccreditationId] = useState('');
  const [city, setCity] = useState('Delhi NCR');

  // Ground partner specific
  const [agencyName, setAgencyName] = useState('');
  const [serviceType, setServiceType] = useState('Airport Pickup & Transport');

  // Staff specific
  const [department, setDepartment] = useState('coordinator');
  const [staffAccessCode, setStaffAccessCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !fullName.trim()) return;

    if (selectedRole === 'coordinator' && staffAccessCode !== 'MEDBRIDGE-2026') {
      setErrorMsg('Invalid staff access code. Use MEDBRIDGE-2026 for staff registration.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const assignedRole = selectedRole === 'coordinator' ? (department as UserRole) : selectedRole;

      // Call demo switch / profile creation
      const res = await fetch('/api/auth/demo-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: assignedRole,
          fullName,
          email,
          country,
          phone,
        }),
      });

      if (res.ok) {
        const destMap: Record<string, string> = {
          patient: '/patient/cases',
          provider_owner: '/provider',
          coordinator: '/ops/copilot',
          case_manager: '/ops/cases',
          compliance_reviewer: '/compliance',
          local_partner: '/partner',
          admin: '/admin',
        };
        router.push(destMap[assignedRole] || '/patient/cases');
        router.refresh();
      } else {
        setErrorMsg('Sign up failed. Please try again.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8faf9] py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
      <div className="max-w-xl w-full mx-auto space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#2f7b62] flex items-center justify-center text-white shadow-sm">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div className="text-left leading-none">
              <span className="font-extrabold text-2xl text-[#0f1b2d] tracking-tight">MedBridge</span>
              <span className="font-extrabold text-2xl text-[#2f7b62]">India</span>
            </div>
          </Link>
          <h2 className="text-xl sm:text-2xl font-black text-[#0f1b2d] tracking-tight">
            Create Your Account
          </h2>
          <p className="text-xs text-gray-500">
            Select your account type to access specialized healthcare workflows.
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-gray-100 p-1.5 rounded-2xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setSelectedRole('patient')}
            className={`py-2 px-2.5 rounded-xl transition flex flex-col items-center gap-1 ${
              selectedRole === 'patient'
                ? 'bg-white text-[#2f7b62] shadow-2xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Patient / Family</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole('provider_owner')}
            className={`py-2 px-2.5 rounded-xl transition flex flex-col items-center gap-1 ${
              selectedRole === 'provider_owner'
                ? 'bg-white text-[#2f7b62] shadow-2xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Hospital / Doctor</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole('local_partner')}
            className={`py-2 px-2.5 rounded-xl transition flex flex-col items-center gap-1 ${
              selectedRole === 'local_partner'
                ? 'bg-white text-[#2f7b62] shadow-2xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Ground Partner</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole('coordinator')}
            className={`py-2 px-2.5 rounded-xl transition flex flex-col items-center gap-1 ${
              selectedRole === 'coordinator'
                ? 'bg-white text-[#2f7b62] shadow-2xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Internal Staff</span>
          </button>
        </div>

        {/* Form Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-4 text-xs">
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSignUp} className="space-y-3.5">
            {/* Common fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  {selectedRole === 'provider_owner'
                    ? 'Lead Contact Name'
                    : selectedRole === 'local_partner'
                    ? 'Agency Manager Name'
                    : 'Full Name'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Tariq Al-Balushi"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">WhatsApp / Phone with Country Code</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+971 50 123 4567"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>
            </div>

            {/* Role Specific: Patient */}
            {selectedRole === 'patient' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-gray-100">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Home Country</label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none text-xs"
                  >
                    <option value="United Arab Emirates">United Arab Emirates</option>
                    <option value="Saudi Arabia">Saudi Arabia</option>
                    <option value="Oman">Oman</option>
                    <option value="Kenya">Kenya</option>
                    <option value="Nigeria">Nigeria</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="Bangladesh">Bangladesh</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Preferred Language</label>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none text-xs"
                  >
                    <option value="English">English</option>
                    <option value="Arabic">Arabic (العربية)</option>
                    <option value="French">French (Français)</option>
                    <option value="Russian">Russian (Русский)</option>
                    <option value="Bengali">Bengali (বাংলা)</option>
                    <option value="Swahili">Swahili</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Treatment Area</label>
                  <select
                    value={treatmentInterest}
                    onChange={(e) => setTreatmentInterest(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none text-xs"
                  >
                    <option value="Cardiology">Cardiology / CABG</option>
                    <option value="Orthopedics">Orthopedics / Knee</option>
                    <option value="Oncology">Oncology / Cancer</option>
                    <option value="Organ Transplants">Liver / Kidney Transplant</option>
                    <option value="Neurology">Neurology & Spine</option>
                    <option value="Fertility">IVF & Fertility</option>
                  </select>
                </div>
              </div>
            )}

            {/* Role Specific: Provider Owner */}
            {selectedRole === 'provider_owner' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-gray-100">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Hospital / Clinic Name</label>
                  <input
                    type="text"
                    required
                    value={institutionName}
                    onChange={(e) => setInstitutionName(e.target.value)}
                    placeholder="e.g. Artemis Hospital"
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">NABH / JCI Accreditation ID</label>
                  <input
                    type="text"
                    required
                    value={accreditationId}
                    onChange={(e) => setAccreditationId(e.target.value)}
                    placeholder="e.g. NABH-2024-HOSP-091"
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Facility City</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none text-xs"
                  >
                    <option value="Delhi NCR">Delhi NCR</option>
                    <option value="Gurgaon">Gurgaon</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Bangalore">Bangalore</option>
                  </select>
                </div>
              </div>
            )}

            {/* Role Specific: Ground Logistics Partner */}
            {selectedRole === 'local_partner' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-gray-100">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Transport / Concierge Agency Name</label>
                  <input
                    type="text"
                    required
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                    placeholder="e.g. CareTransit Mobility Delhi"
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Primary Logistics Service</label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none text-xs"
                  >
                    <option value="Airport Pickup & Transport">Airport Pickup & Tarmac Transport</option>
                    <option value="Medical Interpreter">Certified Medical Interpreter (Arabic/Russian)</option>
                    <option value="Hotel & Travel Concierge">Hotel & Travel Concierge</option>
                  </select>
                </div>
              </div>
            )}

            {/* Role Specific: Internal Staff */}
            {selectedRole === 'coordinator' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-gray-100">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Internal Operations Role</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none text-xs"
                  >
                    <option value="coordinator">Patient Care Coordinator (Live Ops)</option>
                    <option value="compliance_reviewer">Ethics & Compliance Officer (IMC 2002)</option>
                    <option value="admin">Platform Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Staff Access Code</label>
                  <input
                    type="password"
                    required
                    value={staffAccessCode}
                    onChange={(e) => setStaffAccessCode(e.target.value)}
                    placeholder="Enter MEDBRIDGE-2026"
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none text-xs font-mono"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-50 text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition shadow"
            >
              {loading ? 'Creating Account...' : 'Complete Registration'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 text-center text-xs text-gray-500">
            Already have an account?{' '}
            <Link href="/login" className="text-[#2f7b62] font-bold hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
