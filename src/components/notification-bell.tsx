"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import {useLanguage} from "@/context/language-context";
import { notify } from "@/components/feedback";
import { workspaceHref } from "@/lib/workspace-navigation";

import { useState, useEffect, useRef } from "react";
import Link from "@/components/workspace-link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, CheckCheck, Clock, ExternalLink } from "@/components/ui-icons";
import { InAppNotification } from "@/types/database";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";

export function NotificationBell() {
  const {t:uiLabel}=useInterfaceLanguage();
  const {t}=useLanguage();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  // Instant live update on Supabase notifications & cases events
  useRealtimeSync(["notifications"], () => {
    fetchNotifications();
  });

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/notifications");
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Notifications could not be loaded.");
      setError("");
      if (data.notifications) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Notifications could not be loaded. Try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (!response.ok)
        throw new Error(
          "Notifications could not be marked as read. Try again.",
        );
      setError("");
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      notify("All notifications marked as read.", "success");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Notifications could not be updated.",
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const handleNotificationClick = async (notif: InAppNotification) => {
    if (!notif.is_read) {
      fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: notif.id }),
      })
        .then((response) => {
          if (!response.ok)
            throw new Error("Notification could not be marked as read.");
          setNotifications((prev) =>
            prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)),
          );
          setUnreadCount((prev) => Math.max(0, prev - 1));
        })
        .catch((e) =>
          setError(
            e instanceof Error
              ? e.message
              : "Notification could not be updated.",
          ),
        );
    }

    setOpen(false);

    if (notif.link_url) {
      router.push(workspaceHref(pathname, notif.link_url));
    }
  };

  const formatRelativeTime = (isoString: string) => {
    try {
      const now = new Date();
      const date = new Date(isoString);
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return "Yesterday";
      return `${diffDays}d ago`;
    } catch {
      return "Recently";
    }
  };

  return (
    <div ref={dropdownRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          if (!open) fetchNotifications();
        }}
        className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-slate-50 border border-slate-200/80 text-slate-700 hover:text-[#0B5C4C] hover:bg-[#f0fdfa] flex items-center justify-center transition shadow-2xs shrink-0 cursor-pointer"
        title={uiLabel("Notifications")}
        aria-label={uiLabel("View notifications")}
      >
        <Bell strokeWidth={1.35} className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white font-medium text-xs flex items-center justify-center border-2 border-white animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Dropdown */}
      {open && (
        <div className="absolute top-full right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-24px)] rounded-2xl bg-white shadow-sm border border-slate-200/80 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-3.5 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h4 className="font-medium text-sm text-[#0B1F3A]">
                <UiCopy value="Notifications"/>
              </h4>
              {unreadCount > 0 && (
                <span className="bg-[#0B5C4C] text-white text-xs font-medium px-2 py-0.5 rounded-full">
                  {unreadCount} <UiCopy value="new"/>
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={markingAll}
                className="text-xs text-[#0B5C4C] hover:text-[#0B5C4C] font-semibold flex items-center gap-1 transition cursor-pointer"
              >
                <CheckCheck strokeWidth={1.35} className="w-3.5 h-3.5" />
                <span><UiCopy value="Mark all read"/></span>
              </button>
            )}
          </div>

          {/* Notifications List */}
          {error && (
            <p className="px-4 py-3 text-sm text-[#0B5C4C]">
              <FeedbackMessage role="alert">{error}</FeedbackMessage>{" "}
              <button
                type="button"
                className="underline"
                onClick={fetchNotifications}
              >
                Retry
              </button>
            </p>
          )}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-200/70">
            {notifications.length > 0 ? (
              notifications.map((notif) => {
                const isUnread = !notif.is_read;
                return (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-3.5 text-xs transition cursor-pointer flex items-start gap-3 ${
                      isUnread
                        ? "bg-[#f0fdfa]/60 hover:bg-[#f0fdfa]"
                        : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isUnread ? (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0B5C4C] inline-block shadow-2xs" />
                      ) : (
                        <span className="w-2.5 h-2.5 rounded-full bg-gray-200 inline-block" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-1">
                        <h5
                          className={`font-medium truncate text-xs ${isUnread ? "text-[#0B1F3A]" : "text-slate-700"}`}
                        >
                          {t(notif.title)}
                        </h5>
                        <span className="text-xs text-slate-400 shrink-0 font-medium">
                          {formatRelativeTime(notif.created_at)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {notif.body?t(notif.body):null}
                      </p>

                      {notif.link_url && (
                        <span className="text-xs text-[#0B5C4C] font-semibold flex items-center gap-0.5 pt-0.5">
                          <span><UiCopy value="View Details"/></span>
                          <ExternalLink
                            strokeWidth={1.35}
                            className="w-2.5 h-2.5"
                          />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <Bell
                  strokeWidth={1.35}
                  className="w-8 h-8 text-gray-300 mx-auto"
                />
                <p className="text-xs font-semibold text-slate-700">
                  <UiCopy value="All caught up!"/>
                </p>
                <p className="text-xs text-slate-400">
                  <UiCopy value="New quotes, visa letters, and message updates will appear here."/>
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
