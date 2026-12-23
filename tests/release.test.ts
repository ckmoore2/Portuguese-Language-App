import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";
import { azureRecognizer, azureSynthesizer } from "@/lib/audio/azure";
import { ownerDetails } from "@/lib/config";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("keeps public pages available while production accounts are unconfigured", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("DATABASE_URL", "");
  const request = (path: string) => proxy(new NextRequest("https://example.org" + path));
  expect((await request("/learn")).status).toBe(503);
  expect((await request("/api/chat")).headers.get("content-type")).toContain("json");
  expect((await request("/privacy")).status).toBe(200);
  vi.stubEnv("NODE_ENV", "development");
  expect((await request("/learn")).status).toBe(200);
});

it("keeps signups closed with a malformed contact address", () => {
  vi.stubEnv("OWNER_LEGAL_NAME", "Example");
  vi.stubEnv("OWNER_ADDRESS", "Example street");
  vi.stubEnv("OWNER_EMAIL", "not an email");
  expect(ownerDetails()).toBeNull();
});

it("requests Portuguese speech and applies the provider's word-level results offline", async () => {
  const config = { region: "westeurope", key: "dummy" };
  vi.stubEnv("AZURE_SPEECH_VOICE", "pt-PT-RaquelNeural");
  const send = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(new Uint8Array([1, 2])))
    .mockResolvedValueOnce(Response.json({
      RecognitionStatus: "Success",
      NBest: [{ Display: "Olá!", PronunciationAssessment: { PronScore: 87 },
        Words: [{ Word: "olá", PronunciationAssessment: { AccuracyScore: 98 } }] }],
    }));
  vi.stubGlobal("fetch", send);
  await azureSynthesizer(config).synthesize("Olá!", "slow");
  expect(send.mock.calls[0][1]?.body).toContain("pt-PT-RaquelNeural");
  const assessment = await azureRecognizer(config).assess(new ArrayBuffer(44), "Olá!");
  expect(send.mock.calls[1][0]).toContain("language=pt-PT");
  expect(assessment).toMatchObject({ score: 87, words: [{ word: "olá", ok: true }] });
});
