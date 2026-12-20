
export async function onRequestGet({ env }) {
  const configured = Boolean(env.GROQ_API_KEY);

  return new Response(JSON.stringify({
    name: "ET AI",
    online: true,
    configured,
    provider: "Groq",
    model: env.GROQ_MODEL || "openai/gpt-oss-120b"
  }), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
