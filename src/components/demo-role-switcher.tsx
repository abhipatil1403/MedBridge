'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, User, Users, FileCheck2, Building2, Truck, Lock, ArrowRight, RefreshCw, ChevronUp, ChevronDown } from 'lucide-react';
import { UserRole } from '@/types/database';

interface RoleOption {
  role: UserRole;
  label: string;
  name: string;
  portalLink: string;
  icon: any;
  color: string;
}

const ROLES: RoleOption[] = [
  { role: 'patient', label: 'Patient', name: 'Amara Al-Mansoor (UAE)', portalLink: '/patient/cases', icon: User, color: 'bg-emerald-600' },
  { role: 'coordinator', label: 'Care Coordinator', name: 'Priya Sharma (Care Team)', portalLink: '/ops/cases', icon: Users, color: 'bg-blue-600' },
  { role: 'case_manager', label: 'Case Manager', name: 'Dr. Vikram Malhotra', portalLink: '/ops/cases', icon: ShieldCheck, color: 'bg-indigo-600' },
  { role: 'compliance_reviewer', label: 'Compliance Reviewer', name: 'Ananya Sengupta', portalLink: '/compliance', icon: FileCheck2, color: 'bg-amber-600' },
  { role: 'provider_owner', label: 'Hospital Provider', name: 'Dr. Rajesh BLK', portalLink: '/provider', icon: Building2, color: 'bg-teal-600' },
  { role: 'local_partner', label: 'Ground Partner', name: 'Delhi Mobility Logistics', portalLink: '/partner', icon: Truck, color: 'bg-purple-600' },
  { role: 'admin', label: 'Platform Admin', name: 'Siddharth Nambiar', portalLink: '/admin', icon: Lock, color: 'bg-rose-600' },
];

export function DemoRoleSwitcher() {
  const [activeRole, setActiveRole] = useState<UserRole>('patient');
  const [activeName, setActiveName] = useState<string>('Amara Al-Mansoor (UAE)');
  const [isOpen, setIsOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const router = useRouter();
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/auth/current-user')
      .then((res) => res.json())
      .then((data) => {
        if (data.profile) {
          setActiveRole(data.profile.role);
          setActiveName(data.profile.full_name);
        }
      })
      .catch((e) => console.warn('Role fetch warning:', e));

    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const switchRole = async (r: RoleOption) => {
    try {
      setSwitching(true);
      const res = await fetch('/api/auth/demo-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: r.role }),
      });
      if (res.ok) {
        setActiveRole(r.role);
        setActiveName(r.name);
        setIsOpen(false);
        router.push(r.portalLink);
        router.refresh();
      }
    } catch (e) {
      console.error('Role switch failed:', e);
    } finally {
      setSwitching(false);
    }
  };

  const currentRoleObj = ROLES.find((r) => r.role === activeRole) || ROLES[0];
  const CurrentIcon = currentRoleObj.icon;

  return (
    <div ref={popoverRef} className="fixed bottom-4 left-4 z-50 select-none">
      {/* Popover Menu (opens upward) */}
      {isOpen && (
        <div className="absolute bottom-12 left-0 w-80 bg-[#0f1b2d] text-white rounded-2xl shadow-2xl border border-gray-700/80 p-3.5 mb-1 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-gray-700/80">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Demo Role Switcher
              </span>
              <p className="text-xs text-gray-300 font-medium">Switch between all 7 live portals</p>
            </div>
            <Link
              href={currentRoleObj.portalLink}
              onClick={() => setIsOpen(false)}
              className="text-[11px] text-[#2f7b62] bg-[#f0fdfa] hover:bg-emerald-100 font-bold px-2.5 py-1 rounded-lg transition flex items-center gap-1"
            >
              <span>Go to Portal</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
            {ROLES.map((r) => {
              const Icon = r.icon;
              const isSelected = r.role === activeRole;
              return (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => switchRole(r)}
                  disabled={switching}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition ${
                    isSelected
                      ? 'bg-[#2f7b62] text-white shadow-sm'
                      : 'hover:bg-gray-800/80 text-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      isSelected ? 'bg-white text-[#2f7b62]' : 'bg-gray-800 text-gray-300'
                    }`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs truncate">{r.label}</div>
                      <div className={`text-[10px] truncate ${isSelected ? 'text-emerald-100' : 'text-gray-400'}`}>
                        {r.name}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-white flex-shrink-0 ml-2" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating Pill Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 bg-[#0f1b2d] hover:bg-[#17253a] text-white px-3.5 py-2 rounded-full shadow-xl border border-gray-700/80 transition-all text-xs font-semibold hover:scale-[1.02] active:scale-[0.98]"
        title="Switch Demo Stakeholder Persona"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <CurrentIcon className="w-3.5 h-3.5 text-emerald-400" />
        <span className="max-w-[130px] truncate font-medium">Role: {currentRoleObj.label}</span>
        {switching ? (
          <RefreshCw className="w-3 h-3 animate-spin text-gray-400" />
        ) : isOpen ? (
          <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
        ) : (
          <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
        )}
      </button>
    </div>
  );
}
