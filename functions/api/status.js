
export async function onRequestGet({ env }) {
  return new Response(JSON.stringify({
    name: "ET AI",
    online: true,
    configured: Boolean(env.GROQ_API_KEY),
    webSearch: true,
    webSearchMode: env.TAVILY_API_KEY ? "api-key" : "keyless",
    visionConfigured: Boolean(env.GROQ_API_KEY),
    provider: "Groq",
    model: env.GROQ_MODEL || "openai/gpt-oss-120b",
    visionModel: env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b"
  }), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
