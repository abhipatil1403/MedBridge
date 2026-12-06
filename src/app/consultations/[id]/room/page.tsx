import { redirect, notFound } from "next/navigation";
import { consultationActor, readConsultation } from "@/lib/consultations";
import { mayJoinConsultation } from "@/lib/consultation-policy";
import { livekitConfigured } from "@/lib/livekit";
import { ConsultationRoom } from "@/components/consultation-room";
export const dynamic = "force-dynamic";
export default async function RoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let actor;
  try {
    actor = await consultationActor();
  } catch {
    redirect(
      "/login?next=" + encodeURIComponent("/consultations/" + id + "/room"),
    );
  }
  let c;
  try {
    c = await readConsultation(actor, id);
  } catch {
    notFound();
  }
  if (!mayJoinConsultation(actor, c)) notFound();
  return (
    <ConsultationRoom
      appointment={c}
      configured={livekitConfigured()}
      viewerTimezone={actor.timezone || undefined}
    />
  );
}
