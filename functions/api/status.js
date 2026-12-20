
export async function onRequestGet({ env }) {
  const configured = Boolean(env.GEMINI_API_KEY);

  return new Response(JSON.stringify({
    name: "ET AI",
    online: true,
    configured,
    model: env.GEMINI_MODEL || "gemini-2.5-flash"
  }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export async function onRequest({ request }) {
  if (request.method !== "GET") {
    return new Response(
      JSON.stringify({ error: "Método no permitido." }),
      {
        status: 405,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}
