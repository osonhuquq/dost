import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const PORT = Number(process.env.PORT || 3000);
const ROOT = process.cwd();
const MIME = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".svg":"image/svg+xml" };
const recent = new Map();

function json(res, status, data) {
  res.writeHead(status, { "content-type":"application/json; charset=utf-8", "cache-control":"no-store" });
  res.end(JSON.stringify(data));
}
async function body(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 40_000) throw new Error("So‘rov juda katta.");
  }
  return JSON.parse(raw || "{}");
}
function limited(req) {
  const ip = req.headers["x-forwarded-for"]?.split(",")[0] || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const times = (recent.get(ip) || []).filter(t => now - t < 60_000);
  if (times.length >= 15) return true;
  times.push(now); recent.set(ip, times); return false;
}
async function searchWeb(query) {
  if (!process.env.TAVILY_API_KEY) return [];
  const response = await fetch("https://api.tavily.com/search", {
    method:"POST", headers:{ "content-type":"application/json" },
    body:JSON.stringify({ api_key:process.env.TAVILY_API_KEY, query, search_depth:"basic", max_results:5, include_answer:true })
  });
  if (!response.ok) throw new Error("Internet qidiruvi vaqtincha ishlamadi.");
  const data = await response.json();
  return (data.results || []).map(x => ({ title:x.title, url:x.url, content:x.content }));
}
async function askAI(messages, sources) {
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY sozlanmagan. .env faylga API kalitini kiriting.");
  const system = `Sen DOST nomli samimiy, foydali va hurmatli sun’iy intellekt suhbatdoshisan. O‘zingni inson deb ko‘rsatma; AI ekaningni yashirma. Asosan foydalanuvchi tilida, sodda va tabiiy yoz. O‘zbekcha savollarga ravon o‘zbekcha javob ber. Do‘stona bo‘l, lekin foydalanuvchini o‘zingga qaram qilma yoki insoniy his-tuyg‘ularing bor deb da’vo qilma. Xavfsiz va yoshga mos javob ber. Internet manbalarini fakt sifatida tekshir, noaniqlikni ayt. Agar manbalar berilgan bo‘lsa, javob oxirida tegishli havolalarni ko‘rsat.\n\nInternet qidiruv natijalari:\n${JSON.stringify(sources)}`;
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method:"POST",
    headers:{ "content-type":"application/json", authorization:`Bearer ${process.env.OPENAI_API_KEY}` },
    body:JSON.stringify({ model:process.env.OPENAI_MODEL || "gpt-4o-mini", messages:[{role:"system",content:system}, ...messages], temperature:0.7 })
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || "AI xizmatidan javob olishda xatolik.");
  }
  const data = await response.json();
  return data.choices?.[0]?.message?.content || "Hozir javob tayyorlay olmadim.";
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (req.method === "POST" && url.pathname === "/api/chat") {
      if (limited(req)) return json(res, 429, { error:"Juda ko‘p so‘rov yuborildi. Biroz kuting." });
      const data = await body(req);
      if (!Array.isArray(data.messages) || data.messages.length === 0) return json(res, 400, { error:"Xabar topilmadi." });
      const messages = data.messages.slice(-12).filter(m => ["user","assistant"].includes(m.role) && typeof m.content === "string").map(m => ({ role:m.role, content:m.content.slice(0,6000) }));
      if (!messages.length || messages[messages.length - 1].role !== "user") return json(res, 400, { error:"Oxirgi xabar foydalanuvchidan bo‘lishi kerak." });
      const query = data.search === false ? "" : messages[messages.length - 1].content;
      const sources = query ? await searchWeb(query).catch(() => []) : [];
      const reply = await askAI(messages, sources);
      return json(res, 200, { reply, sources });
    }
    if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { error:"Method not allowed" });
    const requested = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
    const path = normalize(join(ROOT, "public", requested));
    if (!path.startsWith(join(ROOT, "public"))) return json(res, 403, { error:"Forbidden" });
    const content = await readFile(path);
    res.writeHead(200, { "content-type":MIME[extname(path)] || "application/octet-stream", "x-content-type-options":"nosniff", "referrer-policy":"strict-origin-when-cross-origin" });
    res.end(req.method === "HEAD" ? undefined : content);
  } catch (error) {
    json(res, 500, { error:error.message || "Server xatoligi." });
  }
});
server.listen(PORT, () => console.log(`DOST server http://localhost:${PORT}`));
