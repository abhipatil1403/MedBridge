import { readConversations } from "./assistant-history";
const running = new Map<string, Promise<void>>();
/** Migrate only this signed-in account's history; guest and other account keys are ignored. */
export function importBrowserChats(accountId: string) {
  const current = running.get(accountId);
  if (current) return current;
  const task = (async () => {
    const prefix = `medbridge_conversations_v1:${accountId}:`;
    for (const key of Object.keys(localStorage).filter((k) =>
      k.startsWith(prefix),
    )) {
      const caseId = key.slice(prefix.length);
      for (const saved of readConversations(localStorage.getItem(key))) {
        const source = `${key}:${saved.id}`,
          marker = `medbridge_chat_imported:${source}`;
        if (localStorage.getItem(marker)) continue;
        const response = await fetch("/api/ai/history/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accountId,
            key: source,
            caseId: caseId === "general" ? undefined : caseId,
            title: saved.title,
            messages: saved.messages.map((m) => ({
              role: m.role,
              content: m.content.slice(0, 16000),
            })),
          }),
        });
        if (!response.ok)
          throw Error(
            "Your earlier chats remain saved on this browser. Reopen the assistant to retry their import.",
          );
        localStorage.setItem(marker, "saved");
      }
    }
  })();
  running.set(accountId, task);
  void task.finally(() => running.delete(accountId)).catch(() => {});
  return task;
}
