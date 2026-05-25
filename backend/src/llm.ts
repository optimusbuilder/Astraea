/**
 * Model id for LangChain `ChatGoogleGenerativeAI` (Gemini API / Google AI Studio).
 *
 * Gemma 4 on the Gemini API (pick one in AI Studio model dropdown):
 * - `gemma-4-26b-a4b-it` — MoE, lower latency / cost (default for this app)
 * - `gemma-4-31b-it` — dense 31B when you need maximum quality
 *
 * Override: `GOOGLE_GENAI_MODEL` or `GEMINI_MODEL` in `.env`
 *
 * @see https://ai.google.dev/gemma/docs/core/gemma_on_gemini_api
 */
export const GOOGLE_GENAI_MODEL =
  process.env.GOOGLE_GENAI_MODEL ||
  process.env.GEMINI_MODEL ||
  "gemma-4-26b-a4b-it";

/**
 * Normalize LangChain / Gemini message content to plain text.
 * For multi-part content (e.g. Gemma thinking + final text), concatenates every `type: "text"` part.
 */
export function contentToPlainText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const texts = content
      .map((b: unknown) => {
        if (
          typeof b === "object" &&
          b !== null &&
          (b as { type?: string }).type === "text" &&
          typeof (b as { text?: string }).text === "string"
        ) {
          return (b as { text: string }).text;
        }
        return "";
      })
      .filter((t) => t.length > 0);
    if (texts.length > 0) return texts.join("\n");
    return content.map((c) => JSON.stringify(c)).join("");
  }
  if (content === null || content === undefined) return "";
  return String(content);
}
