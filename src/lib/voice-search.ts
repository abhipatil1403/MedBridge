export const VOICE_MAX_BYTES = 2 * 1024 * 1024;
export const VOICE_MAX_SECONDS = 25;
const supported = new Set([
  "en",
  "ar",
  "fr",
  "de",
  "ru",
  "es",
  "pt",
  "uz",
  "sv",
  "hi",
  "bn",
  "sw",
  "ha",
  "yo",
]);
export function transcriptionLanguage(value: unknown) {
  return typeof value === "string" && supported.has(value) ? value : undefined;
}
export function voiceErrorMessage(name: string) {
  if (
    ["NotAllowedError", "PermissionDeniedError", "SecurityError"].includes(name)
  )
    return "Microphone access was blocked. Allow it in your browser settings, or type your search.";
  if (["NotFoundError", "DevicesNotFoundError"].includes(name))
    return "No microphone was found. Connect a microphone or type your search.";
  if (["NotReadableError", "TrackStartError"].includes(name))
    return "Your microphone is busy. Close other apps using it and try again.";
  return "Voice search could not start. Please try again or type your search.";
}
export function recordingMime(isSupported: (mime: string) => boolean) {
  return [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ].find(isSupported);
}
export function audioExtension(mime: string) {
  return mime.includes("mp4")
    ? "m4a"
    : mime.includes("ogg")
      ? "ogg"
      : mime.includes("wav")
        ? "wav"
        : "webm";
}
export function validVoiceAudio(type: string, bytes: Uint8Array) {
  const mime = type.split(";")[0].toLowerCase();
  if (
    ![
      "audio/webm",
      "audio/ogg",
      "audio/mp4",
      "audio/wav",
      "audio/x-wav",
      "video/mp4",
    ].includes(mime)
  )
    return false;
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...bytes.slice(start, end));
  if (mime.includes("webm"))
    return (
      bytes[0] === 0x1a &&
      bytes[1] === 0x45 &&
      bytes[2] === 0xdf &&
      bytes[3] === 0xa3
    );
  if (mime.includes("ogg")) return ascii(0, 4) === "OggS";
  if (mime.includes("mp4")) return ascii(4, 8) === "ftyp";
  return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE";
}
export function cleanTranscript(text: unknown) {
  return typeof text === "string"
    ? text
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 180)
    : "";
}
