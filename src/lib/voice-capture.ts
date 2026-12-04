import {
  recordingMime,
  VOICE_MAX_BYTES,
  VOICE_MAX_SECONDS,
} from "./voice-search";
type Callbacks = {
  onListening: () => void;
  onAudio: (blob: Blob) => void;
  onError: (error: Error) => void;
  onLevel?: (level: number) => void;
};
export type CapturePlatform = {
  getStream: () => Promise<MediaStream>;
  createRecorder: (stream: MediaStream, mime?: string) => MediaRecorder;
  supports: (mime: string) => boolean;
  createContext?: () => AudioContext;
};
export function browserCapturePlatform(): CapturePlatform {
  if (
    !navigator.mediaDevices?.getUserMedia ||
    typeof MediaRecorder === "undefined"
  )
    throw Error(
      "Voice search is not supported in this browser. Please type your search.",
    );
  return {
    getStream: () =>
      navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      }),
    createRecorder: (stream, mime) =>
      new MediaRecorder(stream, {
        ...(mime ? { mimeType: mime } : {}),
        audioBitsPerSecond: 64000,
      }),
    supports: (mime) => MediaRecorder.isTypeSupported(mime),
    createContext:
      typeof AudioContext !== "undefined"
        ? () => new AudioContext()
        : undefined,
  };
}
/** Owns only this recording's resources, including permission requests resolved after cancellation. */
export class VoiceCapture {
  private closed = false;
  private stream?: MediaStream;
  private recorder?: MediaRecorder;
  private context?: AudioContext;
  private timer?: ReturnType<typeof setTimeout>;
  private meter?: ReturnType<typeof setInterval>;
  private chunks: Blob[] = [];
  private send = false;
  constructor(
    private platform: CapturePlatform,
    private callbacks: Callbacks,
  ) {}
  private release() {
    clearTimeout(this.timer);
    clearInterval(this.meter);
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = undefined;
    if (this.context) {
      void this.context.close().catch(() => {});
      this.context = undefined;
    }
  }
  async start() {
    try {
      const stream = await this.platform.getStream();
      if (this.closed) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream = stream;
      const recorder = this.platform.createRecorder(
        stream,
        recordingMime(this.platform.supports),
      );
      this.recorder = recorder;
      let size = 0;
      recorder.ondataavailable = (event) => {
        if (event.data.size) {
          size += event.data.size;
          this.chunks.push(event.data);
          if (size > VOICE_MAX_BYTES) {
            this.cancel();
            this.callbacks.onError(
              Error("This recording is too large. Try a shorter search."),
            );
          }
        }
      };
      recorder.onerror = () => {
        if (!this.closed) {
          this.cancel();
          this.callbacks.onError(
            Error("Your recording was interrupted. Please try again."),
          );
        }
      };
      recorder.onstop = () => {
        this.release();
        if (this.send) {
          this.send = false;
          const blob = new Blob(this.chunks, {
            type: recorder.mimeType || this.chunks[0]?.type || "audio/webm",
          });
          this.chunks = [];
          this.callbacks.onAudio(blob);
        } else this.chunks = [];
      };
      recorder.start(250);
      this.callbacks.onListening();
      this.timer = setTimeout(() => this.finish(), VOICE_MAX_SECONDS * 1000);
      try {
        const context = this.platform.createContext?.();
        this.context = context;
        if (context) {
          void context.resume().catch(() => {});
          const analyser = context.createAnalyser();
          analyser.fftSize = 512;
          context.createMediaStreamSource(stream).connect(analyser);
          const bytes = new Uint8Array(analyser.fftSize);
          const start = Date.now();
          let lastSpeech = Date.now(),
            heard = false;
          this.meter = setInterval(() => {
            if (this.closed || context.state !== "running") return;
            analyser.getByteTimeDomainData(bytes);
            let power = 0;
            for (const byte of bytes) power += ((byte - 128) / 128) ** 2;
            const level = Math.sqrt(power / bytes.length);
            this.callbacks.onLevel?.(Math.min(1, level * 8));
            if (level > 0.012) {
              heard = true;
              lastSpeech = Date.now();
            }
            if (
              heard &&
              Date.now() - lastSpeech > 1800 &&
              Date.now() - start > 1200
            )
              this.finish();
            else if (!heard && Date.now() - start > 9000) {
              this.cancel();
              this.callbacks.onError(
                Error("No speech was detected. Try again or type your search."),
              );
            }
          }, 100);
        }
      } catch {
        /* Recording remains available when browser audio metering is unavailable. */
      }
    } catch (error) {
      if (!this.closed) {
        this.closed = true;
        this.release();
        this.callbacks.onError(
          error instanceof Error
            ? error
            : Error("Voice search could not start."),
        );
      }
    }
  }
  finish() {
    if (this.closed) return;
    this.closed = true;
    this.send = true;
    clearTimeout(this.timer);
    clearInterval(this.meter);
    if (this.recorder?.state === "recording") this.recorder.stop();
    else {
      this.send = false;
      this.release();
    }
  }
  cancel() {
    this.closed = true;
    this.send = false;
    clearTimeout(this.timer);
    clearInterval(this.meter);
    if (this.recorder?.state === "recording") this.recorder.stop();
    this.release();
    this.chunks = [];
  }
}
