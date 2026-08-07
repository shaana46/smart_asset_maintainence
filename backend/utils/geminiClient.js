const { GoogleGenerativeAI } = require("@google/generative-ai");

let client = null;
function getClient() {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!client) client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return client;
}

/**
 * Generates a concise, plain-language repair-note summary from raw technician
 * notes/inspection findings/work order history. This is the one place in the
 * system that uses a real generative model rather than the rule engine -
 * summarisation is a good fit for an LLM, whereas health/risk scoring stays
 * on the deterministic rule engine so it stays auditable and explainable.
 *
 * Falls back to a simple local summary if no API key is configured, so the
 * app still works end-to-end in environments without a Gemini key set.
 */
async function summarizeRepairNotes({ assetName, rawNotes }) {
  const genAI = getClient();

  if (!genAI) {
    const trimmed = rawNotes.length > 240 ? rawNotes.slice(0, 240) + "..." : rawNotes;
    return { summary: `[local fallback, no Gemini key set] ${trimmed}`, modelVersion: "local-fallback-v1" };
  }

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  const prompt = [
    "You are summarizing maintenance/repair notes for an operations dashboard.",
    `Asset: ${assetName}`,
    "Raw notes from technicians/inspectors:",
    rawNotes,
    "",
    "Write a concise 2-3 sentence summary in plain language, covering what was found and what was done.",
    "Do not invent facts that are not present in the notes.",
  ].join("\n");

  const result = await model.generateContent(prompt);
  const summary = result.response.text().trim();
  return { summary, modelVersion: "gemini-1.5-flash" };
}

module.exports = { summarizeRepairNotes };
