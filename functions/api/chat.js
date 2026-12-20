
const PERSONALITIES = {
  normal: "Respondé de forma natural, clara y equilibrada.",
  gracioso: "Usá humor espontáneo y bromas suaves cuando encajen, sin perder claridad.",
  amigable: "Sé cálido, amable y cercano, sin fingir ser una persona.",
  creativa: "Sé imaginativo, original y ofrecé ideas interesantes.",
  loco: "Usá mucha energía, expresividad y humor, manteniendo la coherencia.",
  kawai: "Usá un estilo dulce, alegre y adorable, con algunos emojis."
};

const COMMANDS = {
  "/normal": "normal",
  "/gracioso": "gracioso",
  "/amigable": "amigable",
  "/creariva": "creativa",
  "/creativa": "creativa",
  "/loco": "loco",
  "/kawai": "kawai"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.GEMINI_API_KEY) {
      return json({ error: "Falta configurar GEMINI_API_KEY en Cloudflare." }, 500);
    }

    const body = await request.json();
    const message = body.message;
    const history = body.history;
    const personality = body.personality;

    if (typeof message !== "string" || !message.trim()) {
      return json({ error: "Escribí un mensaje." }, 400);
    }

    if (message.length > 5000) {
      return json({ error: "El mensaje es demasiado largo." }, 400);
    }

    const command = COMMANDS[message.trim().toLowerCase()];

    if (command) {
      return json({
        answer: "Personalidad cambiada a " + command + ".",
        personality: command
      });
    }

    const selected = PERSONALITIES[personality] || PERSONALITIES.normal;

    const safeHistory = Array.isArray(history)
      ? history.slice(-12).filter(item =>
          item &&
          ["user", "model"].includes(item.role) &&
          typeof item.text === "string" &&
          item.text.length <= 5000
        )
      : [];

    const contents = [
      ...safeHistory.map(item => ({
        role: item.role,
        parts: [{ text: item.text }]
      })),
      {
        role: "user",
        parts: [{ text: message.trim() }]
      }
    ];

    const systemPrompt = `
Tu nombre es ET AI.
Sos una inteligencia artificial, no una persona humana.
Tu identidad siempre es ET AI.

REGLAS:
- Respondé en español si el usuario habla español.
- Sé útil, coherente y claro.
- No inventes información.
- Reconocé cuando no sabés algo.
- La personalidad solo cambia tu manera de expresarte.
- Conservá tu inteligencia y utilidad en todos los modos.

PERSONALIDAD:
${selected}
`;

    const model = env.GEMINI_MODEL || "gemini-3.8-flash";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }]
          },
          contents,
          generationConfig: {
            temperature: 0.85,
            maxOutputTokens: 2048
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini error:", data.error?.message || response.status);

      return json({
        error: data.error?.message || "Gemini no pudo responder. Revisá tu API Key y el modelo."
      }, 502);
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      return json({
        error: "Gemini no devolvió una respuesta. Intentá nuevamente."
      }, 502);
    }

    return json({ answer });

  } catch (error) {
    console.error("ET AI:", error.message);

    return json({
      error: "No se pudo procesar el mensaje. Revisá la solicitud e intentá nuevamente."
    }, 500);
  }
}
