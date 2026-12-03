'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Stethoscope, MapPin, DollarSign } from 'lucide-react';

export function HeroTriageBar() {
  const router = useRouter();
  const [specialty, setSpecialty] = useState('');
  const [city, setCity] = useState('');
  const [maxBudget, setMaxBudget] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (specialty) params.set('search', specialty);
    if (maxBudget) params.set('budget', maxBudget);
    router.push(`/hospitals${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200/80 bg-white p-1.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5"
    >
      {/* 1. Specialty / Procedure */}
      <div className="sm:col-span-4 flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#FAFAF9] border border-slate-200/60">
        <Stethoscope strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C] shrink-0" />
        <select
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          aria-label="Specialty or Procedure"
          className="w-full bg-transparent text-xs font-medium text-[#0B1F3A] focus:outline-none cursor-pointer"
        >
          <option value="">Specialty / Procedure</option>
          <option value="Cardiac">Cardiac / CABG Bypass</option>
          <option value="Orthopedics">Orthopedics / Knee</option>
          <option value="Oncology">Oncology / Cancer</option>
          <option value="Transplant">Organ Transplant</option>
          <option value="Neuro">Neurosurgery / Spine</option>
          <option value="IVF">Fertility / IVF</option>
        </select>
      </div>

      {/* 2. City */}
      <div className="sm:col-span-3 flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#FAFAF9] border border-slate-200/60">
        <MapPin strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C] shrink-0" />
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          aria-label="Indian Hub City"
          className="w-full bg-transparent text-xs font-medium text-[#0B1F3A] focus:outline-none cursor-pointer"
        >
          <option value="">All Cities</option>
          <option value="Delhi">New Delhi</option>
          <option value="Gurgaon">Gurgaon</option>
          <option value="Mumbai">Mumbai</option>
          <option value="Chennai">Chennai</option>
          <option value="Bangalore">Bangalore</option>
          <option value="Hyderabad">Hyderabad</option>
        </select>
      </div>

      {/* 3. Max Budget */}
      <div className="sm:col-span-2 flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#FAFAF9] border border-slate-200/60">
        <DollarSign strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C] shrink-0" />
        <select
          value={maxBudget}
          onChange={(e) => setMaxBudget(e.target.value)}
          aria-label="Max Budget USD"
          className="w-full bg-transparent text-xs font-medium text-[#0B1F3A] focus:outline-none cursor-pointer"
        >
          <option value="">Any Budget</option>
          <option value="5000">&lt; $5,000</option>
          <option value="10000">&lt; $10,000</option>
          <option value="20000">&lt; $20,000</option>
          <option value="40000">&lt; $40,000</option>
        </select>
      </div>

      {/* 4. Submit CTA */}
      <button
        type="submit"
        className="sm:col-span-3 bg-[#0B5C4C] hover:bg-[#14826D] text-white px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
      >
        <span>Search Hospitals</span>
        <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
      </button>
    </form>
  );
}
