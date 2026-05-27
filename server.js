const http = require("http");

const PORT = Number(process.env.PORT || 8787);
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.1-8b-instant";
const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 64_000) {
        req.destroy();
        reject(new Error("Request too large"));
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function trimHistory(history) {
  if (!Array.isArray(history)) {
    return [];
  }

  return history
    .filter((item) => item && (item.role === "user" || item.role === "assistant"))
    .slice(-8)
    .map((item) => ({
      role: item.role,
      content: String(item.content || "").slice(0, 800),
    }));
}

async function handleChat(req, res) {
  if (!GROQ_API_KEY) {
    sendJson(res, 500, {
      error: "Missing GROQ_API_KEY. Set it before starting the proxy.",
    });
    return;
  }

  let payload;
  try {
    payload = JSON.parse(await readBody(req));
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body." });
    return;
  }

  const message = String(payload.message || "").trim();
  if (!message) {
    sendJson(res, 400, { error: "Missing message." });
    return;
  }

  const npcName = String(payload.npcName || "NPC");
  const npcRole = String(payload.npcRole || "morador da cidade");
  const playerName = String(payload.playerName || "Jogador");

  const messages = [
    {
      role: "system",
      content:
        `Voce e ${npcName}, um NPC dentro de um jogo Roblox. ` +
        `Seu papel: ${npcRole}. Responda em portugues do Brasil, curto, natural e dentro do mundo do jogo. ` +
        "Voce pode conversar, patrulhar a cidade e buscar objetos quando o jogador pedir. Nao diga que e modelo de IA.",
    },
    ...trimHistory(payload.history),
    {
      role: "user",
      content: `${playerName} disse: ${message}`,
    },
  ];

  let groqResponse;
  try {
    groqResponse = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        temperature: 0.75,
        max_tokens: 120,
      }),
    });
  } catch (error) {
    sendJson(res, 502, { error: `Could not reach Groq: ${error.message}` });
    return;
  }

  const text = await groqResponse.text();
  if (!groqResponse.ok) {
    sendJson(res, groqResponse.status, {
      error: "Groq returned an error.",
      details: text.slice(0, 1000),
    });
    return;
  }

  let decoded;
  try {
    decoded = JSON.parse(text);
  } catch {
    sendJson(res, 502, { error: "Groq returned invalid JSON." });
    return;
  }

  const answer = decoded?.choices?.[0]?.message?.content || "";
  sendJson(res, 200, {
    answer: answer || "Nao consegui pensar em uma resposta agora.",
    model: GROQ_MODEL,
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    sendJson(res, 204, {});
    return;
  }

  if (req.method === "GET" && req.url === "/health") {
    sendJson(res, 200, {
      ok: true,
      model: GROQ_MODEL,
      hasKey: Boolean(GROQ_API_KEY),
    });
    return;
  }

  if (req.method === "POST" && req.url === "/chat") {
    await handleChat(req, res);
    return;
  }

  sendJson(res, 404, { error: "Not found." });
});

server.listen(PORT, () => {
  console.log(`Groq Roblox proxy running on http://127.0.0.1:${PORT}`);
  console.log(`Health check: http://127.0.0.1:${PORT}/health`);
});
