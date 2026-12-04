"use client";

import { useState, useEffect } from "react";
import { LogisticsTask } from "@/types/database";
import { Truck, Languages, CheckCircle2, Lock } from "lucide-react";
import { PriceDisplay } from "@/components/price-display";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";

export function PartnerClient({
  initialTasks,
}: {
  initialTasks: LogisticsTask[];
}) {
  const [feedback, setFeedback] = useState("");
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<LogisticsTask[]>(initialTasks);
  useRealtimeSync(["logistics_tasks"]);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "assigned" | "en_route" | "completed" | "delayed"
  >("all");

  const updateStatus = async (
    taskId: string,
    newStatus: "assigned" | "en_route" | "completed",
  ) => {
    if (savingTaskId) return;
    setSavingTaskId(taskId);
    setFeedback("");
    try {
      const response = await fetch("/api/partner/task-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, status: newStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Task update failed");
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId ? { ...t, status: result.task.status } : t,
        ),
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Task update failed");
    } finally {
      setSavingTaskId(null);
    }
  };

  const filteredTasks = tasks.filter((t) =>
    statusFilter === "all" ? true : t.status === statusFilter,
  );

  useEffect(() => setTasks(initialTasks), [initialTasks]);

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
      <div className="workspace-stats">
        <div>
          <p>Assigned</p>
          <strong>{tasks.filter((t) => t.status === "assigned").length}</strong>
        </div>
        <div>
          <p>En route</p>
          <strong>{tasks.filter((t) => t.status === "en_route").length}</strong>
        </div>
        <div>
          <p>Completed</p>
          <strong>
            {tasks.filter((t) => t.status === "completed").length}
          </strong>
        </div>
        <div>
          <p>Delayed</p>
          <strong>{tasks.filter((t) => t.status === "delayed").length}</strong>
        </div>
      </div>
      {/* High-Density Dispatch Table */}
      <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="font-medium text-[#0B1F3A]">
            Assignments ({filteredTasks.length})
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              ["all", "assigned", "en_route", "completed", "delayed"] as const
            ).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`px-2.5 py-1 rounded-lg text-sm font-semibold capitalize border transition cursor-pointer ${
                  statusFilter === filter
                    ? "bg-[#0B5C4C] text-white border-[#0B5C4C]"
                    : "bg-[#FAFAF9] text-slate-600 border-slate-200/80 hover:border-[#0B5C4C]"
                }`}
              >
                {filter === "en_route" ? "En route" : filter.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {filteredTasks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="transport-table w-full text-left text-sm">
              <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Task Type</th>
                  <th className="p-3.5">Passenger</th>
                  <th className="p-3.5">City &amp; Language</th>
                  <th className="p-3.5">Arrival / Schedule</th>
                  <th className="p-3.5">Flight, Terminal &amp; Drop-off</th>
                  <th className="p-3.5">Payout</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTasks.map((task) => {
                  const isCompleted = task.status === "completed";
                  const isInProgress = task.status === "en_route";
                  return (
                    <tr key={task.id} className="hover:bg-[#FAFAF9]">
                      <td data-label="Task" className="p-3.5">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3A] capitalize">
                          {task.task_type === "airport_pickup" ? (
                            <Truck
                              strokeWidth={1.35}
                              className="w-4 h-4 text-[#0B5C4C]"
                            />
                          ) : (
                            <Languages
                              strokeWidth={1.35}
                              className="w-4 h-4 text-[#0B5C4C]"
                            />
                          )}
                          {task.task_type.replace("_", " ")}
                        </span>
                      </td>
                      <td
                        data-label="Traveler"
                        className="p-3.5 font-medium text-[#0B1F3A]"
                      >
                        {task.patient_display_name}
                      </td>
                      <td
                        data-label="Location"
                        className="p-3.5 text-slate-600"
                      >
                        <div>{task.city}</div>
                        <div className="text-sm text-slate-400">
                          {task.language_required || "English"}
                        </div>
                      </td>
                      <td
                        data-label="Schedule"
                        className="p-3.5 font-mono text-sm text-slate-500 whitespace-nowrap"
                      >
                        {task.scheduled_at
                          ? new Date(task.scheduled_at).toLocaleString()
                          : "Not scheduled"}
                      </td>
                      <td
                        data-label="Travel details"
                        className="p-3.5 text-slate-700 max-w-xs"
                      >
                        {task.pickup_or_venue_details}
                      </td>
                      <td data-label="Payout" className="p-3.5">
                        <PriceDisplay
                          amount={task.payout_amount_usd}
                          size="xs"
                          className="text-[#0B5C4C]"
                        />
                      </td>
                      <td data-label="Status" className="p-3.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-sm font-medium uppercase ${
                            isCompleted
                              ? "bg-[#0B5C4C]/10 text-[#0B5C4C]"
                              : isInProgress
                                ? "bg-[#0B1F3A]/10 text-[#0B1F3A]"
                                : "bg-[#D99B26]/15 text-[#9A6B11]"
                          }`}
                        >
                          {task.status.replace("_", " ")}
                        </span>
                      </td>
                      <td
                        data-label="Actions"
                        className="p-3.5 whitespace-nowrap"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          {!isCompleted && !isInProgress && (
                            <button
                              type="button"
                              disabled={savingTaskId !== null}
                              onClick={() => updateStatus(task.id, "en_route")}
                              className="px-2.5 py-1 rounded-lg border border-slate-200/80 bg-white hover:border-[#0B1F3A] text-[#0B1F3A] text-sm font-semibold cursor-pointer"
                            >
                              En Route
                            </button>
                          )}
                          {!isCompleted ? (
                            <button
                              type="button"
                              disabled={savingTaskId !== null || !isInProgress}
                              onClick={() => updateStatus(task.id, "completed")}
                              className="px-2.5 py-1 rounded-lg bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white text-sm font-semibold cursor-pointer"
                            >
                              Complete
                            </button>
                          ) : (
                            <span className="text-[#0B5C4C] inline-flex items-center gap-1 text-sm font-semibold">
                              <CheckCircle2
                                strokeWidth={1.35}
                                className="w-3.5 h-3.5"
                              />
                              Done
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center text-sm text-slate-500">
            {tasks.length === 0 ? (
              <>
                <h3 className="mb-2 text-slate-800">No assignments yet</h3>
                <p>
                  Your care team will add scheduled transfers and interpreter
                  appointments here.
                </p>
              </>
            ) : (
              "No assignments match this filter."
            )}
          </div>
        )}
      </div>
    </div>
  );
}
