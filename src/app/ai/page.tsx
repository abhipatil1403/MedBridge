import { redirect } from "next/navigation";
import { getAiActor } from "@/lib/ai-workspace";
import { AiWorkspace } from "@/components/ai-workspace";
export const dynamic = "force-dynamic";
export const metadata = { title: "Your care assistant | MedBridge India" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  let actor;
  try {
    actor = await getAiActor();
  } catch {
    redirect("/login?next=/ai");
  }
  const { session } = await searchParams;
  return <AiWorkspace actor={actor} initialSession={session} />;
}
