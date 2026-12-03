export type PortalAction = "assistant" | "inquiry";
export interface PortalActionDetails {
  prompt?: string;
  caseId?: string;
}
export const PORTAL_ACTION_EVENTS = {
  assistant: "open_medbridge_ai",
  inquiry: "open_quote_modal",
} as const;

export function portalActionFromHash(hash: string): PortalAction | null {
  if (hash === "#ai-assistant" || hash === "#care-assistant")
    return "assistant";
  if (hash === "#new-inquiry" || hash === "#request-quote") return "inquiry";
  return null;
}
export function caseIdFromPath(pathname: string): string | undefined {
  return pathname.match(
    /^\/patient\/cases\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})(?:\/|$)/i,
  )?.[1];
}
export function openPortalAction(
  action: PortalAction,
  details: PortalActionDetails = {},
) {
  window.dispatchEvent(
    new CustomEvent(PORTAL_ACTION_EVENTS[action], {
      detail:
        action === "inquiry" ? { ...details, intent: "inquiry" } : details,
    }),
  );
}
export function clearPortalActionHash() {
  if (portalActionFromHash(window.location.hash)) {
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search,
    );
  }
}
