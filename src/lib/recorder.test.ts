import { afterEach, describe, expect, it, vi } from "vitest";
import { createRecorderSession } from "./recorder";
import { prepareSpeechSession } from "./audio-session";

class TestContext {
  static instances: TestContext[] = [];
  state = "suspended";
  sampleRate = 48000;
  destination = {};
  processors: { onaudioprocess: ((event: AudioProcessingEvent) => void) | null; connect: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }[] = [];
  constructor() { TestContext.instances.push(this); }
  resume = vi.fn(async () => { this.state = "running"; });
  close = vi.fn(async () => { this.state = "closed"; });
  createMediaStreamSource = vi.fn(() => ({ connect: vi.fn(), disconnect: vi.fn() }));
  createScriptProcessor() {
    const processor = { onaudioprocess: null as ((event: AudioProcessingEvent) => void) | null, connect: vi.fn(), disconnect: vi.fn() };
    this.processors.push(processor);
    return processor;
  }
}

const sessions: ReturnType<typeof createRecorderSession>[] = [];
afterEach(() => {
  sessions.forEach((session) => session.release());
  sessions.length = 0;
  TestContext.instances = [];
  vi.unstubAllGlobals();
});

function setup() {
  const track = { enabled: true, readyState: "live", stop: vi.fn(() => { track.readyState = "ended"; }) };
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
  const getUserMedia = vi.fn(async () => stream);
  const audioSession = { type: "auto" };
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia }, audioSession });
  vi.stubGlobal("AudioContext", TestContext);
  const session = createRecorderSession();
  sessions.push(session);
  return { session, track, getUserMedia, audioSession, stream };
}

function feed(samples: number) {
  const processor = TestContext.instances[0]?.processors.at(-1);
  if (!processor?.onaudioprocess) throw new Error("Recording processor missing");
  const output = new Float32Array(samples).fill(1);
  processor.onaudioprocess({
    inputBuffer: { getChannelData: () => new Float32Array(samples).fill(0.2) },
    outputBuffer: { getChannelData: () => output },
  } as unknown as AudioProcessingEvent);
  return output;
}

describe("exercise microphone session", () => {
  it("records repeatedly without reacquiring permission or stopping the track", async () => {
    const { session, track, getUserMedia } = setup();
    for (let attempt = 0; attempt < 3; attempt++) {
      const rec = await session.start();
      expect(track.enabled).toBe(true);
      expect(feed(24000).every((sample) => sample === 0)).toBe(true);
      const audio = await rec.stop();
      expect(audio.seconds).toBe(0.5);
      expect(audio.peak).toBeCloseTo(0.2);
      expect(track.enabled).toBe(false);
      expect(track.stop).not.toHaveBeenCalled();
    }
    expect(getUserMedia).toHaveBeenCalledOnce();
    expect(TestContext.instances).toHaveLength(1);
    expect(TestContext.instances[0]?.close).not.toHaveBeenCalled();
  });

  it("retains capture mode when read-aloud runs between attempts", async () => {
    const { session, audioSession } = setup();
    const first = await session.start();
    await first.stop();
    prepareSpeechSession();
    expect(audioSession.type).toBe("play-and-record");
    const second = await session.start();
    second.cancel();
    session.release();
    prepareSpeechSession();
    expect(audioSession.type).toBe("playback");
  });

  it("fully releases on leaving or backgrounding and can restart on return", async () => {
    const { session, track, getUserMedia } = setup();
    const rec = await session.start();
    session.release();
    session.release();
    rec.cancel();
    expect(track.stop).toHaveBeenCalledOnce();
    expect(TestContext.instances[0]?.close).toHaveBeenCalledOnce();
    expect(TestContext.instances[0]?.processors[0]?.onaudioprocess).toBeNull();
    track.readyState = "live";
    const next = await session.start();
    next.cancel();
    expect(getUserMedia).toHaveBeenCalledTimes(2);
  });

  it("rejects overlapping starts while permission is pending", async () => {
    const { session, stream, getUserMedia } = setup();
    let resolve: ((value: typeof stream) => void) | undefined;
    getUserMedia.mockImplementationOnce(() => new Promise((done) => { resolve = done; }));
    const pending = session.start();
    await expect(session.start()).rejects.toThrow("läuft bereits");
    resolve?.(stream);
    (await pending).cancel();
    expect(getUserMedia).toHaveBeenCalledOnce();
  });

  it("releases permission granted after the exercise has already been left", async () => {
    const { session, stream, track, getUserMedia } = setup();
    let resolve: ((value: typeof stream) => void) | undefined;
    getUserMedia.mockImplementationOnce(() => new Promise((done) => { resolve = done; }));
    const pending = session.start();
    session.release();
    resolve?.(stream);
    await expect(pending).rejects.toThrow("beendet");
    expect(track.stop).toHaveBeenCalledOnce();
  });

  it("mutes capture at the six-second limit even if the timer is delayed", async () => {
    const { session, track } = setup();
    const rec = await session.start();
    feed(48000 * 7);
    expect(track.enabled).toBe(false);
    expect((await rec.stop()).seconds).toBe(6);
  });

  it("cleans up initialization errors and permits a new attempt", async () => {
    const { session, track } = setup();
    const resume = vi.spyOn(TestContext.prototype, "createScriptProcessor").mockImplementationOnce(() => { throw new Error("Audio failed"); });
    await expect(session.start()).rejects.toThrow("Audio failed");
    expect(track.stop).toHaveBeenCalledOnce();
    track.readyState = "live";
    (await session.start()).cancel();
    resume.mockRestore();
  });

});