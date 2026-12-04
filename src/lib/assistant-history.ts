export interface SavedMessage {
  role: "user" | "assistant";
  content: string;
  uiCards?: any[];
}
export interface SavedConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: SavedMessage[];
}
export const welcomeMessage: SavedMessage = {
  role: "assistant",
  content:
    "Find hospitals, compare costs or plan your next step. What would you like help with?",
};
export function historyKey(accountId: string, caseId?: string) {
  return `medbridge_conversations_v1:${encodeURIComponent(accountId)}:${caseId || "general"}`;
}
export function readConversations(raw: string | null): SavedConversation[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (c) =>
          typeof c?.id === "string" &&
          typeof c.title === "string" &&
          typeof c.updatedAt === "string" &&
          Array.isArray(c.messages),
      )
      .slice(0, 20)
      .map((c) => ({
        ...c,
        title: c.title.slice(0, 100),
        messages: c.messages
          .filter(
            (m: any) =>
              ["user", "assistant"].includes(m?.role) &&
              typeof m.content === "string",
          )
          .slice(-50)
          .map((m: any) => ({
            role: m.role,
            content: m.content.slice(0, 20000),
            ...(Array.isArray(m.uiCards)
              ? { uiCards: m.uiCards.slice(0, 12) }
              : {}),
          })),
      }))
      .filter((c) => c.messages.length);
  } catch {
    return [];
  }
}
export function saveConversation(
  previous: SavedConversation[],
  id: string,
  messages: SavedMessage[],
): SavedConversation[] {
  const first = messages.find((m) => m.role === "user");
  if (!first) return previous;
  const conversation = {
    id,
    title: first.content.slice(0, 72),
    updatedAt: new Date().toISOString(),
    messages: messages.slice(-50),
  };
  return [conversation, ...previous.filter((c) => c.id !== id)].slice(0, 20);
}
