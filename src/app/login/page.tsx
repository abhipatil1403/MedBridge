'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Stethoscope,
  Lock,
  Mail,
  User,
  Users,
  Building2,
  FileCheck2,
  Truck,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { UserRole } from '@/types/database';
import { createClient } from '@/lib/supabase/client';

interface DemoPersona {
  role: UserRole;
  label: string;
  name: string;
  email: string;
  details: string;
  portalLink: string;
  icon: any;
  color: string;
}

const DEMO_PERSONAS: DemoPersona[] = [
  {
    role: 'patient',
    label: 'International Patient / Family',
    name: 'Amara Al-Mansoor',
    email: 'amara@demo.medbridge.in',
    details: 'Patient from UAE seeking cardiac & orthopedic options',
    portalLink: '/patient/cases',
    icon: User,
    color: 'bg-emerald-600',
  },
  {
    role: 'coordinator',
    label: 'Care Coordinator',
    name: 'Priya Sharma',
    email: 'priya.ops@medbridge.in',
    details: 'Delhi Hub coordinator managing quotes & medical visa',
    portalLink: '/ops/copilot',
    icon: Users,
    color: 'bg-blue-600',
  },
  {
    role: 'provider_owner',
    label: 'Hospital Desk / Doctor',
    name: 'Dr. Rajesh (BLK-Max Hospital)',
    email: 'rajesh.blk@medbridge.in',
    details: 'International patient department administrator',
    portalLink: '/provider',
    icon: Building2,
    color: 'bg-teal-600',
  },
  {
    role: 'compliance_reviewer',
    label: 'Regulatory Compliance Officer',
    name: 'Ananya Sengupta',
    email: 'ananya.compliance@medbridge.in',
    details: 'Enforces Indian Medical Council Ethics Code 2002',
    portalLink: '/compliance',
    icon: FileCheck2,
    color: 'bg-amber-600',
  },
  {
    role: 'local_partner',
    label: 'Ground Mobility & Interpreter',
    name: 'Delhi Mobility Logistics',
    email: 'delhi.mobility@medbridge.in',
    details: 'Airport tarmac transit, wheelchair & translation partner',
    portalLink: '/partner',
    icon: Truck,
    color: 'bg-purple-600',
  },
  {
    role: 'admin',
    label: 'Platform Administrator',
    name: 'Siddharth Nambiar',
    email: 'siddharth.admin@medbridge.in',
    details: 'Executive governance, taxonomy & source crawler registry',
    portalLink: '/admin',
    icon: Lock,
    color: 'bg-rose-600',
  },
];

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showDemoSection, setShowDemoSection] = useState(true);
  const [switchingRole, setSwitchingRole] = useState<string | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get('redirect');

  const supabase = createClient();

  const handleStandardLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;

    setLoading(true);
    setErrorMsg('');

    try {
      // 1. Authenticate with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      });

      // 2. Synchronize role & user cookies via demo-login route
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || authError?.message || 'Invalid email or password credentials.');
      }

      // Notify other components (Navbar, etc.)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('medbridge_auth_changed'));
      }

      const destination = redirectTarget || data.redirectUrl || '/patient/cases';
      router.push(destination);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (persona: DemoPersona) => {
    setSwitchingRole(persona.role);
    setErrorMsg('');

    try {
      // 1. Sign in to Supabase Auth with known password
      await supabase.auth.signInWithPassword({
        email: persona.email,
        password: 'MedBridge@2026',
      }).catch((e) => {
        console.warn('Client Supabase auth notice:', e.message);
      });

      // 2. Set server cookies & audit log
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: persona.role, email: persona.email }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to initialize demo role session.');
      }

      // Notify Navbar
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('medbridge_auth_changed'));
      }

      const destination = redirectTarget || data.redirectUrl || persona.portalLink;
      router.push(destination);
      router.refresh();
    } catch (e: any) {
      setErrorMsg('Role switch failed: ' + e.message);
    } finally {
      setSwitchingRole(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8faf9] py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
      <div className="max-w-md w-full mx-auto space-y-6">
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
            Sign In to Your Account
          </h2>
          <p className="text-xs text-gray-500">
            Access your patient care cases, hospital quote inbox, or operations console.
          </p>
        </div>

        {/* Redirect Notice */}
        {redirectTarget && (
          <div className="bg-blue-50 border border-blue-200 text-blue-800 p-3 rounded-2xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <span>Please sign in with authorized credentials to access this protected portal.</span>
          </div>
        )}

        {/* Standard Email / Password Form */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-4 text-xs">
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleStandardLogin} className="space-y-3.5">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="patient@example.com or staff@hospital.com"
                  className="w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-50 text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition shadow"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 text-center text-xs text-gray-500">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="text-[#2f7b62] font-bold hover:underline">
              Create an Account
            </Link>
          </div>
        </div>

        {/* Collapsible Quick Demo Role Cards (Dedicated for Evaluation on /login) */}
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden text-xs">
          <button
            type="button"
            onClick={() => setShowDemoSection(!showDemoSection)}
            className="w-full p-4 flex items-center justify-between bg-gray-50/70 hover:bg-gray-100/60 transition"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#2f7b62]" />
              <span className="font-extrabold text-xs text-gray-900">
                Quick 1-Click Demo Persona Sign-In
              </span>
            </div>
            {showDemoSection ? (
              <ChevronUp className="w-4 h-4 text-gray-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-500" />
            )}
          </button>

          {showDemoSection && (
            <div className="p-4 space-y-2.5 bg-white divide-y divide-gray-100">
              <p className="text-[11px] text-gray-500 pb-1">
                Select any seeded demo role to test full end-to-end functionality without typing credentials:
              </p>
              {DEMO_PERSONAS.map((persona) => {
                const Icon = persona.icon;
                const isCurrent = switchingRole === persona.role;
                return (
                  <div
                    key={persona.role}
                    className="pt-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-8 h-8 rounded-xl ${persona.color} text-white flex items-center justify-center flex-shrink-0`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-gray-900 truncate">{persona.name}</div>
                        <div className="text-[10px] text-gray-500 truncate">{persona.label} ({persona.email})</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => handleDemoLogin(persona)}
                      className="bg-[#f0fdfa] hover:bg-[#2f7b62] text-[#2f7b62] hover:text-white border border-[#2f7b62]/30 px-3 py-1.5 rounded-xl font-bold text-[11px] transition flex items-center gap-1 flex-shrink-0"
                    >
                      <span>{isCurrent ? 'Loading...' : 'Sign In'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#f8faf9] flex items-center justify-center text-xs text-gray-500 font-semibold">
        Loading MedBridge Portal Auth...
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
