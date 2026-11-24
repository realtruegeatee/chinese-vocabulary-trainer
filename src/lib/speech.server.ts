export const SPEECH_MODEL = "google/gemini-3.1-flash-tts-preview";

export async function requestSpeech(text: string) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return Response.json({ message: "Sprachausgabe ist nicht konfiguriert." }, { status: 401 });
  return fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: SPEECH_MODEL,
      contents: [{ role: "user", parts: [{ text: `Read only the following Chinese text aloud in clear, natural Standard Mandarin, at a measured pace for a language learner. Do not read these instructions or add anything:\n${text}` }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } },
      stream_format: "sse",
    }),
  });
}