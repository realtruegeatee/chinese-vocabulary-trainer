import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession: vi.fn(async () => ({
    data: { session: { user: { id: "learner" }, access_token: "test-token" } },
  })) } },
}));

import { clearSpeechCache, playMandarin } from "./speech-player";

class TestAudioContext {
  static instances: TestAudioContext[] = [];
  state = "suspended";
  sampleRate = 48000;
  currentTime = 0;
  destination = {};
  constructor(options?: AudioContextOptions) {
    // Reproduce devices that cannot open an output context at 24 kHz.
    if (options?.sampleRate === 24000) throw new Error("Unsupported output sample rate");
    TestAudioContext.instances.push(this);
  }
  createBuffer = vi.fn((_channels: number, length: number, rate: number) => ({
    duration: length / rate, copyToChannel: vi.fn(),
  }));
  createBufferSource() {
    const source = { buffer: null, connect: vi.fn(), onended: null as (() => void) | null,
      start: () => { queueMicrotask(() => source.onended?.()); }, stop: vi.fn() };
    return source;
  }
  resume = vi.fn(async () => { this.state = "running"; });
  close = vi.fn(async () => { this.state = "closed"; });
}

afterEach(() => {
  clearSpeechCache();
  TestAudioContext.instances = [];
  vi.unstubAllGlobals();
});

function mockSpeech() {
  vi.stubGlobal("AudioContext", TestAudioContext);
  vi.stubGlobal("fetch", vi.fn(async () => new Response(
    'data: {"type":"speech.audio.delta","audio":"AH//fw=="}\n\ndata: {"type":"speech.audio.done"}\n\n',
    { headers: { "Content-Type": "text/event-stream" } },
  )));
}

describe("Mandarin audio output", () => {
  it("uses the device output rate while decoding speech at 24 kHz and replays without synthesis", async () => {
    mockSpeech();
    await playMandarin("你好");
    const context = TestAudioContext.instances[0];
    expect(context?.createBuffer).toHaveBeenCalledWith(1, 1, 48000);
    expect(context?.createBuffer).toHaveBeenCalledWith(1, 2, 24000);
    expect(context?.resume).toHaveBeenCalledOnce();
    expect(context?.close).toHaveBeenCalledOnce();
    await playMandarin("你好");
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("allows another click after audio initialization fails", async () => {
    vi.stubGlobal("AudioContext", class { constructor() { throw new Error("Audio unavailable"); } });
    await expect(playMandarin("你好")).rejects.toThrow("Audio unavailable");
    mockSpeech();
    await expect(playMandarin("你好")).resolves.toBeUndefined();
  });

  it("resumes output if the browser suspends it while waiting for speech", async () => {
    mockSpeech();
    const originalFetch = fetch;
    vi.stubGlobal("fetch", vi.fn(async (...args: Parameters<typeof fetch>) => {
      const context = TestAudioContext.instances[0];
      if (context) context.state = "suspended";
      return originalFetch(...args);
    }));
    await playMandarin("你好");
    expect(TestAudioContext.instances[0]?.resume).toHaveBeenCalledTimes(2);
  });
});