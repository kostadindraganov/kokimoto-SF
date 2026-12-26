import { afterEach, describe, expect, it, vi } from "vitest";
import { MemorySecretStore } from "../src/services/secrets";
import { VoiceService } from "../src/services/voice/voice-service";

const settings = {
  get: () => ({
    voice: {
      dictation: {
        engine: "9router",
        language: "bg",
        nineRouter: { baseUrl: "https://9router.example/", model: "aai/universal-2" },
      },
    },
  }),
} as never;

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("VoiceService 9Router dictation", () => {
  it("transcribes through the 9Router gateway with its model and key", async () => {
    vi.stubEnv("CODEDEN_9ROUTER_API_KEY", "gateway-key");
    let url = "";
    let auth = "";
    let model = "";
    let language = "";
    const fetchStub = async (input: string, init: RequestInit) => {
      url = input;
      auth = (init.headers as Record<string, string>).authorization ?? "";
      const form = init.body as FormData;
      model = String(form.get("model"));
      language = String(form.get("language"));
      return new Response(JSON.stringify({ text: "здравей" }), { status: 200 });
    };
    const voice = new VoiceService({
      secrets: new MemorySecretStore(),
      settings,
      fetch: fetchStub as never,
    });
    const result = await voice.transcribe(
      { bytes: new Uint8Array([1, 2, 3]), mediaType: "audio/wav", fileName: "clip.wav" },
      {},
    );
    expect(url).toBe("https://9router.example/v1/audio/transcriptions");
    expect(auth).toBe("Bearer gateway-key");
    expect(model).toBe("aai/universal-2");
    expect(language).toBe("bg");
    expect(result.text).toBe("здравей");
    expect(result.engine).toBe("9router");
  });
});
