import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { NextRequest } from "next/server";
import { VoiceCapture, type CapturePlatform } from "../src/lib/voice-capture";
import {
  validVoiceAudio,
  recordingMime,
  transcriptionLanguage,
  cleanTranscript,
  VOICE_MAX_BYTES,
  voiceErrorMessage,
} from "../src/lib/voice-search";
import { heroDestination, catalogueSuggestions } from "../src/lib/hero-search";

function setup(getStream?: () => Promise<MediaStream>, broken = false) {
  let stops = 0,
    listening = 0;
  const audio: Blob[] = [],
    errors: Error[] = [];
  const stream = {
    getTracks: () => [{ stop: () => stops++ }],
  } as unknown as MediaStream;
  const recorder = {
    state: "inactive",
    mimeType: "audio/webm",
    ondataavailable: null as any,
    onstop: null as any,
    onerror: null as any,
    start() {
      if (broken) throw Error("Recorder unavailable");
      this.state = "recording";
    },
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({
        data: new Blob([new Uint8Array(1200)], { type: "audio/webm" }),
      });
      this.onstop?.();
    },
  };
  const platform: CapturePlatform = {
    getStream: getStream || (async () => stream),
    supports: (mime) => mime === "audio/webm",
    createRecorder: () => recorder as unknown as MediaRecorder,
  };
  const capture = new VoiceCapture(platform, {
    onListening: () => listening++,
    onAudio: (blob) => audio.push(blob),
    onError: (error) => errors.push(error),
  });
  return {
    capture,
    stream,
    recorder,
    audio,
    errors,
    stops: () => stops,
    listening: () => listening,
  };
}
test("permission resolved after cancellation stops its stream without recording", async () => {
  let grant!: (stream: MediaStream) => void;
  const state = setup(
    () =>
      new Promise((resolve) => {
        grant = resolve;
      }),
  );
  const pending = state.capture.start();
  state.capture.cancel();
  grant(state.stream);
  await pending;
  assert.equal(state.stops(), 1);
  assert.equal(state.listening(), 0);
  assert.equal(state.audio.length, 0);
});
test("finishing delivers final audio once and releases the microphone", async () => {
  const state = setup();
  await state.capture.start();
  state.capture.finish();
  state.capture.finish();
  state.capture.cancel();
  assert.equal(state.audio.length, 1);
  assert.equal(state.audio[0].size, 1200);
  assert.equal(state.stops(), 1);
});
test("cancel discards the recorder's final chunk and stops the microphone", async () => {
  const state = setup();
  await state.capture.start();
  state.capture.cancel();
  assert.equal(state.audio.length, 0);
  assert.equal(state.stops(), 1);
});
test("permission denial and recorder failures release resources with actionable errors", async () => {
  const denied = setup(async () => {
    throw new DOMException("Denied", "NotAllowedError");
  });
  await denied.capture.start();
  assert.equal(denied.listening(), 0);
  assert.equal(denied.errors[0].name, "NotAllowedError");
  assert.match(voiceErrorMessage(denied.errors[0].name), /browser settings/);
  const broken = setup(undefined, true);
  await broken.capture.start();
  assert.equal(broken.stops(), 1);
  assert.equal(broken.audio.length, 0);
  assert.equal(broken.errors.length, 1);
});
test("recorder interruptions release resources and never transcribe", async () => {
  const state = setup();
  await state.capture.start();
  state.recorder.onerror();
  assert.equal(state.stops(), 1);
  assert.equal(state.audio.length, 0);
  assert.match(state.errors[0].message, /interrupted/);
});
test("voice formats validate bytes, use compatible recording types and bound transcripts", () => {
  assert.equal(
    recordingMime((m) => m === "audio/mp4"),
    "audio/mp4",
  );
  assert.equal(
    validVoiceAudio(
      "audio/webm;codecs=opus",
      new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]),
    ),
    true,
  );
  assert.equal(
    validVoiceAudio("audio/webm", new TextEncoder().encode("not audio")),
    false,
  );
  assert.equal(
    validVoiceAudio("text/html", new TextEncoder().encode("RIFF0000WAVE")),
    false,
  );
  assert.equal(transcriptionLanguage("ar"), "ar");
  assert.equal(transcriptionLanguage("ky"), undefined);
  assert.equal(
    cleanTranscript(" knee\n replacement\u0000 "),
    "knee replacement",
  );
  assert.equal(cleanTranscript("x".repeat(300)).length, 180);
});
test("spoken and translated catalogue queries open real destinations", () => {
  const options = catalogueSuggestions([
    { treatment_name: "Knee replacement", slug: "knee-replacement" },
    { specialty_name: "Cardiology" },
  ]);
  assert.equal(
    heroDestination("Knee replacement in Delhi.", "", options),
    "/treatments/knee-replacement",
  );
  assert.equal(
    heroDestination("Show me hospitals in New Delhi, please.", "", options),
    "/hospitals?city=Delhi",
  );
  assert.equal(
    heroDestination("Cardiology in Mumbai", "", options),
    "/doctors?city=Mumbai&specialty=Cardiology",
  );
  const translate = (s: string) =>
    s === "Knee replacement" ? "استبدال الركبة" : s;
  assert.equal(
    heroDestination("استبدال الركبة", "", options, translate),
    "/treatments/knee-replacement",
  );
  assert.equal(
    heroDestination("Custom Hospital", "Chennai", options),
    "/hospitals?city=Chennai&search=Custom+Hospital",
  );
  assert.equal(
    heroDestination("Dr. Pradeep Jain in Delhi", "", options),
    "/doctors?city=Delhi&search=Pradeep+Jain",
  );
  assert.equal(
    heroDestination("Hospital A in Delhi", "", options),
    "/hospitals?city=Delhi&search=Hospital+A",
  );
  assert.ok(
    heroDestination("Knee replacement", "", [
      {
        label: "Knee replacement",
        kind: "Treatment",
        href: "https://example.com",
      },
    ]).startsWith("/hospitals?"),
  );
});

let admin: any,
  originalRpc: any,
  transcriber: any,
  originalTranscribe: any,
  post: any;
before(async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL ||= "https://unit-test.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY ||= "test-key";
  process.env.GROQ_API_KEY ||= "test-key";
  admin = (await import("../src/lib/supabase/admin")).supabaseAdmin;
  originalRpc = admin.rpc;
  transcriber = (await import("../src/lib/voice-transcription"))
    .voiceTranscriber;
  originalTranscribe = transcriber.transcribe;
  post = (await import("../src/app/api/search/voice/route")).POST;
});
after(() => {
  admin.rpc = originalRpc;
  transcriber.transcribe = originalTranscribe;
});
function request({
  type = "audio/wav",
  size = 1200,
  origin = "https://medbridge.test",
  length = "",
} = {}) {
  const bytes = new Uint8Array(size);
  bytes.set(new TextEncoder().encode("RIFF0000WAVE"));
  const form = new FormData();
  form.set("audio", new File([bytes], "voice.wav", { type }));
  form.set("language", "ar");
  return new NextRequest("https://medbridge.test/api/search/voice", {
    method: "POST",
    headers: { origin, ...(length ? { "content-length": length } : {}) },
    body: form,
  });
}
test("voice API rejects foreign origins, oversize bodies and non-audio before transcription", async () => {
  admin.rpc = () => {
    throw Error("Unexpected DB access");
  };
  transcriber.transcribe = () => {
    throw Error("Unexpected transcription");
  };
  assert.equal(
    (await post(request({ origin: "https://elsewhere.test" }))).status,
    403,
  );
  assert.equal(
    (await post(request({ length: String(VOICE_MAX_BYTES + 70000) }))).status,
    413,
  );
  assert.equal((await post(request({ type: "text/html" }))).status, 415);
});
test("voice API uses a hashed rate key and returns only cleaned transcript", async () => {
  admin.rpc = async (name: string, args: any) => {
    assert.equal(name, "mb_allow_voice_search");
    assert.match(args.p_key, /^[a-f0-9]{64}$/);
    return { data: true, error: null };
  };
  transcriber.transcribe = async (
    file: File,
    language: string,
    signal: AbortSignal,
  ) => {
    assert.equal(file.type, "audio/wav");
    assert.equal(language, "ar");
    assert.equal(signal.aborted, false);
    return "Knee\n replacement in Delhi.";
  };
  const res = await post(request());
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), { text: "Knee replacement in Delhi." });
});
test("voice API handles rate limits, missing speech and provider failures inline", async () => {
  admin.rpc = async () => ({ data: false, error: null });
  let res = await post(request());
  assert.equal(res.status, 429);
  assert.equal(res.headers.get("retry-after"), "60");
  admin.rpc = async () => ({ data: true, error: null });
  transcriber.transcribe = async () => " ";
  assert.equal((await post(request())).status, 422);
  transcriber.transcribe = async () => {
    throw Error("PRIVATE PROVIDER ERROR");
  };
  res = await post(request());
  assert.equal(res.status, 503);
  assert.doesNotMatch(JSON.stringify(await res.json()), /PRIVATE/);
});
