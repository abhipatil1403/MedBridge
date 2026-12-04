import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Pass a synthetic recording, never a patient recording. No microphone is opened.
const base = process.env.VERIFY_BASE_URL || "http://localhost:3100";
const audioPath = process.env.VOICE_TEST_AUDIO;
if (!audioPath)
  throw Error(
    "Set VOICE_TEST_AUDIO to a WAV recording of 'Knee replacement in Delhi'.",
  );
const home = await fetch(base).then((r) => {
  assert.equal(r.status, 200);
  return r.text();
});
assert.match(home, /hero-mic-button/);
assert.match(home, /hero-search-hint/);
assert.match(home, /chatbot\.webp/);
const logo = await fetch(
  `${base}/_next/image?url=%2Fimages%2Fchatbot.webp&w=96&q=75`,
);
assert.equal(logo.status, 200);
assert.match(logo.headers.get("content-type"), /image\//);
const form = new FormData();
form.set(
  "audio",
  new File([await readFile(audioPath)], "synthetic-voice.wav", {
    type: "audio/wav",
  }),
);
form.set("language", "en");
const response = await fetch(`${base}/api/search/voice`, {
  method: "POST",
  headers: { Origin: new URL(base).origin },
  body: form,
  signal: AbortSignal.timeout(30000),
});
const result = await response.json();
assert.equal(response.status, 200, JSON.stringify(result));
assert.match(result.text, /knee.*replacement.*delhi/i);
assert.equal(response.headers.get("cache-control"), "no-store");
assert.equal((await fetch(`${base}/treatments/knee-replacement`)).status, 200);
console.log(
  "Verified supplied chatbot logo, hero microphone/hints, real speech transcription and treatment destination.",
);
