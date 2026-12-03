import { supabaseAdmin } from '@/lib/supabase/admin';
import { TreatmentsClient } from './treatments-client';

export const revalidate = 60;

export default async function TreatmentsPage() {
  // Fetch all cost estimates joined with hospital data
  const { data: costs } = await supabaseAdmin
    .from('cost_estimates')
    .select('*, hospital:hospitals(name, city, slug, accreditations, public_rating)')
    .order('hospital_stay_days', { ascending: false })
    .order('min_cost_usd', { ascending: false });

  return (
    <div className="bg-[#f8faf9] min-h-screen py-10">
      <div className="container-custom space-y-8">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                Transparent Pricing Architecture
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-[#0f1b2d] tracking-tight">
                Surgical & Procedure Cost Packages in India
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl">
                Compare 145+ indicative treatment packages across JCI accredited hospitals. Includes detailed itemized inclusions (OT charges, surgeon fees, stay) and exclusions. Save 70-85% vs Western private hospital pricing.
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl text-xs text-amber-800 font-semibold flex items-center gap-2">
              <span>*Indicative Estimates Only · Final Quote Issued by Hospital</span>
            </div>
          </div>
        </div>

        {/* Client Interactive Table & Filters */}
        <TreatmentsClient initialCosts={costs || []} />
      </div>
    </div>
  );
}
