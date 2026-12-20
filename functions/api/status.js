
export async function onRequestGet({ env }) {
  return new Response(JSON.stringify({
    name: "ET AI",
    online: true,
    configured: Boolean(env.GEMINI_API_KEY)
  }), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}
