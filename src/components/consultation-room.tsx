"use client";
import { FeedbackMessage } from "@/components/feedback";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  VideoTrack,
  useTracks,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
  useConnectionState,
  useChat,
  useParticipantInfo,
  StartAudio,
} from "@livekit/components-react";
import { Track, RoomEvent, ConnectionState } from "livekit-client";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  PhoneOff,
  MessageSquare,
  Users,
  ArrowLeft,
} from "lucide-react";
import { roomWindow } from "@/lib/consultation-client-policy";
import { useLanguage } from "@/context/language-context";
import { formatZonedTime, browserTimezone } from "@/lib/geography";
const meta = (value?: string) => {
  try {
    return JSON.parse(value || "{}");
  } catch {
    return {};
  }
};
export function ConsultationRoom({
  appointment,
  configured,
  viewerTimezone,
}: {
  appointment: any;
  configured: boolean;
  viewerTimezone?: string;
}) {
  const { t } = useLanguage();
  const [ticket, setTicket] = useState<any>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [left, setLeft] = useState(false),
    [camera, setCamera] = useState(true),
    [mic, setMic] = useState(true);
  const preview = useRef<HTMLVideoElement>(null),
    media = useRef<MediaStream | null>(null);
  const [clock, setClock] = useState(() => Date.now());
  const [zone, setZone] = useState("UTC");
  useEffect(() => {
    setZone(viewerTimezone || browserTimezone());
    const timer = setInterval(() => setClock(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [viewerTimezone]);
  const availability = roomWindow(appointment, clock);
  const stopPreview = () => {
    media.current?.getTracks().forEach((t) => t.stop());
    media.current = null;
  };
  useEffect(() => () => stopPreview(), []);
  async function check() {
    setError("");
    try {
      stopPreview();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: camera,
        audio: mic,
      });
      media.current = stream;
      if (preview.current) preview.current.srcObject = stream;
    } catch {
      setError(
        t(
          "Camera or microphone access was not granted. Check your browser permissions, or join with your camera and microphone off.",
        ),
      );
    }
  }
  async function join() {
    setError("");
    setBusy(true);
    try {
      const r = await fetch("/api/consultations/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: appointment.id, action: "join" }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      stopPreview();
      setTicket(d);
      setLeft(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (ticket && !left)
    return (
      <LiveKitRoom
        className="consult-room"
        token={ticket.token}
        serverUrl={ticket.url}
        connect
        audio={ticket.host && mic}
        video={ticket.host && camera}
        options={{ adaptiveStream: true, dynacast: true }}
        onError={() =>
          setError(
            t(
              "The video connection could not be established. Check your network and try joining again.",
            ),
          )
        }
        onMediaDeviceFailure={() =>
          setError(
            t(
              "A camera or microphone is unavailable. Check browser permissions.",
            ),
          )
        }
        onDisconnected={() => {
          setLeft(true);
          setTicket(null);
        }}
      >
        <Meeting
          appointment={appointment}
          host={ticket.host}
          initialCamera={camera}
          initialMic={mic}
          error={error}
          setError={setError}
        />
      </LiveKitRoom>
    );
  return (
    <main className="consult-lobby">
      <Link
        href={"/consultations/" + appointment.id}
        className="ai-text-button"
      >
        <ArrowLeft size={16} />
        {t("Back to appointment")}
      </Link>
      <div className="consult-lobby-grid">
        <div className="consult-preview">
          <video ref={preview} autoPlay playsInline muted />
          <div className="consult-preview-label">
            {t("Your camera preview")}
          </div>
        </div>
        <div>
          <p className="landing-eyebrow">{t("Private consultation")}</p>
          <h1>
            {t(
              left
                ? "You left the consultation"
                : "Ready for your appointment?",
            )}
          </h1>
          <p>{appointment.doctor?.full_name}</p>
          <p>
            {appointment.starts_at
              ? new Date(appointment.starts_at).toLocaleString("en", {
                  timeZone: zone,
                }) +
                " · " +
                zone
              : t("The appointment time has not been confirmed.")}
          </p>
          <p className="text-sm">
            Patient time:{" "}
            {formatZonedTime(
              appointment.starts_at,
              appointment.patient_timezone ||
                appointment.patient?.timezone ||
                "UTC",
            )}
            <br />
            Specialist / scheduling time:{" "}
            {formatZonedTime(
              appointment.starts_at,
              appointment.timezone || "Asia/Kolkata",
            )}
          </p>
          <div className="consult-device-choices">
            <label>
              <input
                type="checkbox"
                checked={camera}
                onChange={(e) => {
                  setCamera(e.target.checked);
                  stopPreview();
                }}
              />
              {t("Camera")}
            </label>
            <label>
              <input
                type="checkbox"
                checked={mic}
                onChange={(e) => {
                  setMic(e.target.checked);
                  stopPreview();
                }}
              />
              {t("Microphone")}
            </label>
          </div>
          <button
            className="editorial-button-outline"
            disabled={!camera && !mic}
            onClick={() => void check()}
          >
            {t("Check camera and microphone")}
          </button>
          {error && (
            <FeedbackMessage
              role="alert"
              className="ai-inline-error mt-4"
              inline
            >
              {error}
            </FeedbackMessage>
          )}
          {!availability.open && (
            <p className="ai-small mt-4">{t(availability.reason)}</p>
          )}
          {!configured && (
            <p className="ai-inline-error mt-4">
              {t(
                "Video consultations are being set up. Contact your care team before the appointment.",
              )}
            </p>
          )}
          <button
            className="editorial-button mt-5"
            disabled={!configured || busy || !availability.open}
            onClick={() => void join()}
          >
            {t(busy ? "Joining…" : "Join consultation")}
          </button>
          <p className="ai-small mt-4">
            {t(
              "Only the assigned patient, specialist and hospital staff can join. Your specialist admits you from the waiting room.",
            )}
          </p>
        </div>
      </div>
    </main>
  );
}
function Meeting({
  appointment,
  host,
  initialCamera,
  initialMic,
  error,
  setError,
}: {
  appointment: any;
  host: boolean;
  initialCamera: boolean;
  initialMic: boolean;
  error: string;
  setError: (s: string) => void;
}) {
  const { t } = useLanguage(),
    room = useRoomContext(),
    connection = useConnectionState();
  const {
    localParticipant,
    isCameraEnabled,
    isMicrophoneEnabled,
    isScreenShareEnabled,
  } = useLocalParticipant();
  const { metadata } = useParticipantInfo({ participant: localParticipant });
  const admitted = host || meta(metadata).admitted === true;
  const participants = useParticipants({
    updateOnlyOn: [
      RoomEvent.ParticipantMetadataChanged,
      RoomEvent.ParticipantPermissionsChanged,
    ],
  });
  const tracks = useTracks([
    { source: Track.Source.Camera, withPlaceholder: true },
    { source: Track.Source.ScreenShare, withPlaceholder: false },
  ]);
  const { chatMessages, send, isSending } = useChat();
  const [panel, setPanel] = useState<"people" | "chat" | null>(null),
    [text, setText] = useState(""),
    [admitting, setAdmitting] = useState("");
  useEffect(() => {
    if (admitted && !host) {
      void localParticipant
        .setMicrophoneEnabled(initialMic)
        .catch(() => setError(t("Microphone access was not granted.")));
      void localParticipant
        .setCameraEnabled(initialCamera)
        .catch(() => setError(t("Camera access was not granted.")));
    }
  }, [
    admitted,
    host,
    localParticipant,
    initialMic,
    initialCamera,
    setError,
    t,
  ]);
  useEffect(() => {
    let active = true;
    const poll = setInterval(async () => {
      try {
        const r = await fetch("/api/consultations?id=" + appointment.id, {
          cache: "no-store",
        });
        const d = await r.json();
        if (!active) return;
        if (
          !r.ok ||
          d.appointment.status !== "confirmed" ||
          d.appointment.room_ended_at ||
          d.appointment.schedule_version !== appointment.schedule_version ||
          Date.now() >
            Date.parse(d.appointment.starts_at) +
              (d.appointment.duration_minutes + 60) * 60_000
        )
          void room.disconnect();
      } catch {}
    }, 15000);
    return () => {
      active = false;
      clearInterval(poll);
    };
  }, [appointment.id, appointment.schedule_version, room]);
  async function toggle(kind: "camera" | "mic" | "screen") {
    try {
      setError("");
      if (kind === "camera")
        await localParticipant.setCameraEnabled(!isCameraEnabled);
      if (kind === "mic")
        await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
      if (kind === "screen")
        await localParticipant.setScreenShareEnabled(!isScreenShareEnabled);
    } catch {
      setError(
        t(
          "The device or screen could not be shared. Check browser permissions and try again.",
        ),
      );
    }
  }
  async function admit(identity: string) {
    setAdmitting(identity);
    try {
      const r = await fetch("/api/consultations/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: appointment.id, action: "admit", identity }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAdmitting("");
    }
  }
  const waiting = participants.filter(
    (p) => !p.isLocal && !meta(p.metadata).admitted,
  );
  return (
    <>
      <header className="consult-room-header">
        <div>
          <strong>{t("Your consultation")}</strong>
          <span>{appointment.doctor?.full_name}</span>
        </div>
        <span className="consult-connection">
          {t(
            connection === ConnectionState.Reconnecting
              ? "Reconnecting…"
              : connection === ConnectionState.Connected
                ? "Connected"
                : "Connecting…",
          )}
        </span>
      </header>
      {error && (
        <p role="alert" className="ai-inline-error">
          {error}
          <button onClick={() => setError("")}>×</button>
        </p>
      )}
      <div className="consult-room-body">
        {!admitted ? (
          <div className="consult-waiting">
            <ClockIcon />
            <h1>{t("You are in the waiting room")}</h1>
            <p>
              {t(
                "Your specialist will admit you shortly. Your camera and microphone are not shared until you are admitted.",
              )}
            </p>
          </div>
        ) : (
          <div
            className={
              "consult-video-grid " +
              (tracks.some((x) => x.source === Track.Source.ScreenShare)
                ? "has-screen"
                : "")
            }
          >
            {tracks
              .filter((ref) => meta(ref.participant.metadata).admitted)
              .map((ref) => (
                <div
                  key={ref.participant.identity + ref.source}
                  className={
                    "consult-video-tile " +
                    (ref.source === Track.Source.ScreenShare ? "is-screen" : "")
                  }
                >
                  {ref.publication && !ref.publication.isMuted ? (
                    <VideoTrack trackRef={ref as any} />
                  ) : (
                    <div className="consult-avatar">
                      {(ref.participant.name || ref.participant.identity).slice(
                        0,
                        1,
                      )}
                    </div>
                  )}
                  <span>
                    {ref.participant.isLocal ? t("You") : ref.participant.name}
                    {ref.source === Track.Source.ScreenShare
                      ? " · " + t("Screen share")
                      : ""}
                  </span>
                </div>
              ))}
          </div>
        )}
        {admitted && panel && (
          <aside className="consult-room-panel">
            <div className="consult-panel-heading">
              <h2>{t(panel === "people" ? "Participants" : "Meeting chat")}</h2>
              <button aria-label={t("Close")} onClick={() => setPanel(null)}>
                ×
              </button>
            </div>
            {panel === "people" ? (
              participants.map((p) => (
                <div className="consult-person" key={p.identity}>
                  <span>
                    {p.name || t("Participant")}
                    <small>
                      {t(
                        meta(p.metadata).role === "host"
                          ? "Care team"
                          : meta(p.metadata).admitted
                            ? "Patient"
                            : "Waiting to join",
                      )}
                    </small>
                  </span>
                  {host &&
                    !meta(p.metadata).admitted &&
                    p.identity === appointment.patient_id && (
                      <button
                        disabled={!!admitting}
                        className="ai-text-button"
                        onClick={() => void admit(p.identity)}
                      >
                        {t("Admit")}
                      </button>
                    )}
                </div>
              ))
            ) : (
              <>
                <div className="consult-chat-list">
                  {chatMessages.map((m) => (
                    <div key={m.id || m.timestamp}>
                      <strong>{m.from?.name || t("Participant")}</strong>
                      <p>{m.message}</p>
                    </div>
                  ))}
                  <p className="ai-small">
                    {t(
                      "Meeting chat is available during this call. Save important medical guidance in the consultation summary.",
                    )}
                  </p>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (text.trim())
                      void send(text.trim())
                        .then(() => setText(""))
                        .catch(() =>
                          setError(t("The message could not be sent.")),
                        );
                  }}
                >
                  <input
                    className="editorial-field"
                    value={text}
                    maxLength={2000}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={t("Message the participants")}
                  />
                  <button
                    className="editorial-button mt-2"
                    disabled={isSending || !text.trim()}
                  >
                    {t("Send")}
                  </button>
                </form>
              </>
            )}
          </aside>
        )}
      </div>
      {host && waiting.length > 0 && (
        <div className="consult-admit-banner">
          <span>
            {waiting.map((p) => p.name).join(", ")} {t("is waiting to join")}
          </span>
          <button
            disabled={!!admitting}
            className="editorial-button"
            onClick={() => void admit(waiting[0].identity)}
          >
            {t("Admit patient")}
          </button>
        </div>
      )}
      <footer className="consult-room-controls">
        {admitted && (
          <>
            <button
              aria-label={t(
                isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone",
              )}
              aria-pressed={isMicrophoneEnabled}
              onClick={() => void toggle("mic")}
            >
              {isMicrophoneEnabled ? <Mic /> : <MicOff />}
            </button>
            <button
              aria-label={t(
                isCameraEnabled ? "Turn camera off" : "Turn camera on",
              )}
              aria-pressed={isCameraEnabled}
              onClick={() => void toggle("camera")}
            >
              {isCameraEnabled ? <Video /> : <VideoOff />}
            </button>
            <button
              aria-label={t("Share screen")}
              aria-pressed={isScreenShareEnabled}
              onClick={() => void toggle("screen")}
            >
              <MonitorUp />
            </button>
            <button
              aria-label={t("Meeting chat")}
              aria-pressed={panel === "chat"}
              onClick={() => setPanel(panel === "chat" ? null : "chat")}
            >
              <MessageSquare />
            </button>
            <button
              aria-label={t("Participants")}
              aria-pressed={panel === "people"}
              onClick={() => setPanel(panel === "people" ? null : "people")}
            >
              <Users />
            </button>
          </>
        )}
        <button
          className="consult-leave"
          aria-label={t("Leave consultation")}
          onClick={() => void room.disconnect()}
        >
          <PhoneOff />
          {t("Leave")}
        </button>
      </footer>
      <RoomAudioRenderer />
      <StartAudio
        label={t("Enable meeting audio")}
        className="consult-start-audio"
      />
    </>
  );
}
function ClockIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
    >
      <circle cx="16" cy="16" r="12" />
      <path d="M16 8v8l5 3" />
    </svg>
  );
}
