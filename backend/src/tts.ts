import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { Readable } from "stream";

/**
 * Voice assignments for each courtroom character.
 * These map to ElevenLabs pre-made voices.
 */
const VOICE_MAP: Record<string, string> = {
  // Judge — authoritative, measured, British broadcaster
  judge: "onwK4e9ZLuTAKqWW03F9",       // Daniel - Steady Broadcaster
  // Opposing Counsel (ADA Sarah Chen) — confident, professional female
  opposing_counsel: "XrExE9yKIg1WjnnlVkGX", // Matilda - Knowledgable, Professional
  opposing: "XrExE9yKIg1WjnnlVkGX",
  // Witness — deep, slightly nervous/defensive
  witness: "nPczCjzI2devNBz1zQrb",       // Brian - Deep, Resonant and Comforting
};

const DEFAULT_VOICE = "nPczCjzI2devNBz1zQrb"; // Brian (witness) as fallback

let _client: ElevenLabsClient | null = null;

function getClient(): ElevenLabsClient | null {
  if (_client) return _client;
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return null;
  _client = new ElevenLabsClient({ apiKey: key });
  return _client;
}

/**
 * Generate TTS audio for a courtroom speaker.
 * Returns a Node Readable stream of mp3 audio, or null if ElevenLabs is unavailable.
 */
export async function generateSpeech(
  speaker: string,
  text: string
): Promise<Readable | null> {
  const client = getClient();
  if (!client) return null;

  const voiceId = VOICE_MAP[speaker.toLowerCase()] || DEFAULT_VOICE;

  try {
    const audioStream = await client.textToSpeech.stream(voiceId, {
      text,
      modelId: "eleven_multilingual_v2",
    });

    // The SDK returns an async iterable of chunks; convert to Node Readable
    const readable = new Readable({
      read() {},
    });

    (async () => {
      try {
        for await (const chunk of audioStream) {
          readable.push(chunk);
        }
        readable.push(null);
      } catch (err) {
        readable.destroy(err instanceof Error ? err : new Error(String(err)));
      }
    })();

    return readable;
  } catch (err) {
    console.error(`[TTS] ElevenLabs error for ${speaker}:`, err);
    return null;
  }
}

export function isElevenLabsConfigured(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY);
}
