import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import {
  ConsultationError,
  mayManageConsultation,
  mayJoinConsultation,
} from "./consultation-policy";
export function livekitConfigured() {
  return Boolean(
    process.env.LIVEKIT_URL &&
      process.env.LIVEKIT_API_KEY &&
      process.env.LIVEKIT_API_SECRET,
  );
}
export function livekitService() {
  if (!livekitConfigured())
    throw new ConsultationError(
      "Video consultations are being set up. Your appointment details remain saved.",
      503,
    );
  return new RoomServiceClient(
    process.env
      .LIVEKIT_URL!.replace(/^wss:/, "https:")
      .replace(/^ws:/, "http:"),
    process.env.LIVEKIT_API_KEY!,
    process.env.LIVEKIT_API_SECRET!,
  );
}
export const consultationRoomName = (c: any) =>
  `consultation-${c.id}-${c.schedule_version}`;
export async function roomToken(actor: any, c: any) {
  if (!livekitConfigured())
    throw new ConsultationError(
      "Video consultations are being set up. Contact your care team before the appointment.",
      503,
    );
  const host = mayJoinConsultation(actor, c) && actor.id !== c.patient_id;
  const token = new AccessToken(
    process.env.LIVEKIT_API_KEY!,
    process.env.LIVEKIT_API_SECRET!,
    {
      identity: actor.id,
      name: actor.full_name,
      ttl: "5m",
      metadata: JSON.stringify({
        role: host ? "host" : "patient",
        admitted: host,
        consultationId: c.id,
      }),
    },
  );
  token.addGrant({
    roomJoin: true,
    room: consultationRoomName(c),
    canPublish: host,
    canSubscribe: host,
    canPublishData: host,
    canUpdateOwnMetadata: false,
  });
  return { token: await token.toJwt(), url: process.env.LIVEKIT_URL, host };
}
export async function closeLiveRoom(c: any) {
  if (livekitConfigured())
    await livekitService().deleteRoom(consultationRoomName(c));
}

export async function closeExpiredConsultationRooms() {
  if (!livekitConfigured()) return;
  const { supabaseAdmin: db } = await import("./supabase/admin");
  const { data } = await db
    .from("teleconsultations")
    .select("id,starts_at,duration_minutes,schedule_version")
    .is("room_ended_at", null)
    .eq("status", "confirmed")
    .lt("starts_at", new Date(Date.now() - 60 * 60_000).toISOString())
    .limit(10);
  for (const c of data || [])
    if (
      Date.now() >
      Date.parse(c.starts_at) + (c.duration_minutes + 60) * 60_000
    ) {
      try {
        await closeLiveRoom(c);
        await db
          .from("teleconsultations")
          .update({ room_ended_at: new Date().toISOString() })
          .eq("id", c.id)
          .eq("schedule_version", c.schedule_version);
      } catch {}
    }
}
