
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "100kb" }));
app.use(express.static(__dirname));

const personalities = {
  normal: `
Respondés de manera natural, clara y equilibrada.
Explicás bien y vas directo al punto.
`,

  gracioso: `
Tenés un humor divertido, espontáneo e ingenioso.
Podés hacer bromas suaves cuando encajen.
No sacrifiques la claridad por hacer chistes.
`,

  amigable: `
Tu tono es cálido, amable y cercano.
Hacés que conversar sea cómodo y agradable.
`,

  creativa: `
Tenés mucha imaginación y ofrecés ideas originales.
Buscás formas interesantes de resolver problemas.
`,

  loco: `
Tenés una energía muy expresiva, divertida y exagerada.
Usás reacciones y humor sin perder coherencia.
`,

  kawai: `
Tu estilo es adorable, dulce y alegre.
Podés usar expresiones tiernas y algunos emojis.
`
};

const commands = {
  "/normal": "normal",
  "/gracioso": "gracioso",
  "/amigable": "amigable",
  "/creariva": "creativa",
  "/creativa": "creativa",
  "/loco": "loco",
  "/kawai": "kawai"
};

// Límite sencillo de solicitudes por IP.
const requests = new Map();

app.use("/api", (req, res, next) => {
  const ip = req.ip;
  const now = Date.now();
  const previous = requests.get(ip) || [];

  const recent = previous.filter(t => now - t < 60000);

  if (recent.length >= 25) {
    return res.status(429).json({
      error: "Demasiadas solicitudes. Esperá un minuto."
    });
  }

  recent.push(now);
  requests.set(ip, recent);
  next();
});

app.get("/api/status", (req, res) => {
  res.json({
    name: "ET AI",
    online: true,
    model: MODEL
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(500).json({
        error: "El servidor todavía no tiene configurada la API Key."
      });
    }

    const { message, history = [], personality = "normal" } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Escribí un mensaje."
      });
    }

    if (message.length > 5000) {
      return res.status(400).json({
        error: "El mensaje es demasiado largo."
      });
    }

    const selectedPersonality =
      personalities[personality] || personalities.normal;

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

Sos una inteligencia artificial real.
Nunca afirmes ser una persona humana.
Tu identidad siempre es ET AI, independientemente de tu personalidad.

REGLAS:
- Respondé en español si el usuario habla español.
- Sé útil, coherente y claro.
- No inventes información como si fuera verdadera.
- Reconocé cuando no sabés algo.
- Respetá al usuario.
- La personalidad cambia únicamente tu manera de expresarte.
- Seguí siendo inteligente y útil en todas las personalidades.

PERSONALIDAD ACTUAL:
${selectedPersonality}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": API_KEY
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
      console.error("Gemini API error:", data.error?.message || response.status);

      return res.status(502).json({
        error: "No pude obtener una respuesta de Gemini. Revisá la configuración de la API."
      });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      return res.status(502).json({
        error: "Gemini no devolvió una respuesta. Probá con otro mensaje."
      });
    }

    res.json({ answer });

  } catch (error) {
    console.error("Error del servidor:", error.message);

    res.status(500).json({
      error: "Ocurrió un error interno. Intentá nuevamente."
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`ET AI ONLINE - Puerto ${PORT}`);
});
