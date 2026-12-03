'use client';

import { useState } from 'react';
import { LogisticsTask } from '@/types/database';
import {
  Truck,
  Languages,
  Calendar,
  MapPin,
  CheckCircle2,
  Clock,
  Navigation,
  PhoneCall,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';
import { useRealtimeSync } from '@/hooks/use-realtime-sync';

export function PartnerClient({ initialTasks }: { initialTasks: LogisticsTask[] }) {
  const [tasks, setTasks] = useState<LogisticsTask[]>(initialTasks);

  // Live Supabase Realtime synchronization across ground logistics tasks
  useRealtimeSync(['logistics_tasks']);
  const [statusFilter, setStatusFilter] = useState<'all' | 'assigned' | 'in_progress' | 'completed'>('all');

  const updateStatus = async (taskId: string, newStatus: 'assigned' | 'in_progress' | 'completed') => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      const res = await fetch('/api/partner/task-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId, status: newStatus }),
      });
      if (!res.ok) {
        console.warn('Task status update warning');
      }
    } catch (err: any) {
      console.error('Failed to update task status:', err);
    }
  };

  const filteredTasks = tasks.filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter));

  return (
    <div className="space-y-6">
      {/* Privacy Shield Banner (PRD TRIP-4) */}
      <div className="bg-[#0f1b2d] text-white p-6 rounded-3xl space-y-2 text-xs border border-gray-800 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <Lock className="w-4 h-4" />
            <span>Strict Privacy Shield Active (PRD TRIP-4 & Indian DPDP Act 2023)</span>
          </div>
          <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2.5 py-0.5 rounded-full font-mono text-[10px]">
            Data Isolated
          </span>
        </div>
        <p className="text-gray-300 leading-relaxed text-[11px]">
          Ground mobility partners have zero visibility into medical conditions, surgical procedures, doctor names, or hospital clinical charts. Only passenger display names, flight arrival coordinates, language requirements, and venue transit routes are delivered.
        </p>
      </div>

      {/* Control & Filter Header */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-extrabold text-gray-900">
            Assigned Ground Tasks ({filteredTasks.length})
          </h2>
          <span className="text-gray-400 font-medium">· Real-time Driver & Concierge Dispatch</span>
        </div>

        <div className="flex items-center gap-1.5">
          {(['all', 'assigned', 'in_progress', 'completed'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1.5 rounded-xl font-bold capitalize transition ${
                statusFilter === filter
                  ? 'bg-[#2f7b62] text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {filter.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Task Dispatch Cards */}
      {filteredTasks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredTasks.map((task) => {
            const isCompleted = task.status === 'completed';
            const isInProgress = task.status === 'in_progress';

            return (
              <div
                key={task.id}
                className={`bg-white rounded-3xl p-6 border shadow-xs transition space-y-4 text-xs ${
                  isCompleted
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : isInProgress
                    ? 'border-blue-300 ring-2 ring-blue-100'
                    : 'border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                      {task.task_type === 'airport_pickup' ? (
                        <Truck className="w-5 h-5" />
                      ) : (
                        <Languages className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-purple-700 tracking-wider">
                        {task.task_type.replace('_', ' ')}
                      </span>
                      <h3 className="font-extrabold text-base text-gray-900 mt-0.5">
                        {task.patient_display_name}
                      </h3>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                        isCompleted
                          ? 'bg-emerald-100 text-emerald-800'
                          : isInProgress
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {task.status.replace('_', ' ')}
                    </span>
                    <div className="mt-1">
                      <PriceDisplay amount={task.payout_amount_usd} className="text-sm font-black text-[#2f7b62]" />
                    </div>
                  </div>
                </div>

                <div className="bg-[#f8faf9] p-4 rounded-2xl border border-gray-100 space-y-2.5">
                  <div className="flex items-start gap-2 text-gray-700">
                    <Navigation className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                    <span className="font-medium leading-relaxed">{task.pickup_or_venue_details}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200/80 text-[11px] text-gray-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />
                      <span>{new Date(task.scheduled_at).toUTCString()}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-semibold text-gray-700">
                      <Languages className="w-3.5 h-3.5 text-purple-600" />
                      <span>Language: {task.language_required || 'English'}</span>
                    </div>
                  </div>
                </div>

                {/* Status Update Actions */}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-[11px] text-gray-400">Driver Milestone Control</span>

                  <div className="flex items-center gap-2">
                    {!isCompleted && !isInProgress && (
                      <button
                        type="button"
                        onClick={() => updateStatus(task.id, 'in_progress')}
                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 px-3.5 py-1.5 rounded-xl font-bold transition"
                      >
                        En Route
                      </button>
                    )}
                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={() => updateStatus(task.id, 'completed')}
                        className="bg-[#2f7b62] hover:bg-[#266450] text-white px-4 py-1.5 rounded-xl font-bold transition shadow"
                      >
                        Mark Completed
                      </button>
                    )}
                    {isCompleted && (
                      <span className="text-emerald-700 font-bold flex items-center gap-1 text-[11px]">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Task Finalized & Payout Disbursed</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-200 text-gray-500 space-y-3">
          <Truck className="w-10 h-10 text-gray-300 mx-auto" />
          <h4 className="font-bold text-base text-gray-900">No Ground Dispatches</h4>
          <p className="text-xs max-w-sm mx-auto">
            No active airport pickups or translator tasks match this filter. When patients confirm travel, dispatch orders appear here automatically.
          </p>
        </div>
      )}
    </div>
  );
}
