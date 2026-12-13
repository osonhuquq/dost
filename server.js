import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = resolve(process.cwd(), "public");
const MIME = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".svg":"image/svg+xml", ".png":"image/png", ".ico":"image/x-icon" };
const requests = new Map();

function sendJson(res, status, data) {
  res.writeHead(status, { "content-type":"application/json; charset=utf-8", "cache-control":"no-store", "x-content-type-options":"nosniff" });
  res.end(JSON.stringify(data));
}
function securityHeaders(res) {
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("referrer-policy", "strict-origin-when-cross-origin");
  res.setHeader("x-frame-options", "DENY");
  res.setHeader("permissions-policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("content-security-policy", "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'self'; frame-ancestors 'none'");
}
async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 40_000) throw Object.assign(new Error("So‘rov juda katta."), { status:413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); }
  catch { throw Object.assign(new Error("JSON so‘rovi noto‘g‘ri."), { status:400 }); }
}
function rateLimited(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim() || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const recent = (requests.get(ip) || []).filter(t => now - t < 60_000);
  if (recent.length >= 15) return true;
  recent.push(now);
  requests.set(ip, recent);
  if (requests.size > 2000) for (const [key, times] of requests) if (!times.length || now - times[times.length - 1] > 120_000) requests.delete(key);
  return false;
}
async function searchWeb(query) {
  if (!process.env.TAVILY_API_KEY) return [];
  const response = await fetch("https://api.tavily.com/search", {
    method:"POST", headers:{ "content-type":"application/json" },
    body:JSON.stringify({ api_key:process.env.TAVILY_API_KEY, query, search_depth:"basic", max_results:5, include_answer:true }),
    signal:AbortSignal.timeout(12_000)
  });
  if (!response.ok) throw new Error("Internet qidiruvi vaqtincha ishlamadi.");
  const data = await response.json();
  return (data.results || []).map(x => ({ title:x.title, url:x.url, content:x.content }));
}
async function askAI(messages, sources) {
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY hali server sozlamalariga kiritilmagan.");
  const system = `Sen DOST nomli samimiy, foydali va hurmatli sun’iy intellekt suhbatdoshisan. O‘zingni inson deb ko‘rsatma; AI ekaningni yashirma. Asosan foydalanuvchi tilida, sodda va tabiiy yoz. O‘zbekcha savollarga ravon o‘zbekcha javob ber. Do‘stona bo‘l, lekin foydalanuvchini o‘zingga qaram qilma yoki insoniy his-tuyg‘ularing bor deb da’vo qilma. Xavfsiz va yoshga mos javob ber. Internet manbalarini fakt sifatida tekshir, noaniqlikni ayt. Agar manbalar berilgan bo‘lsa, javob oxirida tegishli havolalarni ko‘rsat.\n\nInternet qidiruv natijalari:\n${JSON.stringify(sources)}`;
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method:"POST",
    headers:{ "content-type":"application/json", authorization:`Bearer ${process.env.OPENAI_API_KEY}` },
    body:JSON.stringify({ model:process.env.OPENAI_MODEL || "gpt-4o-mini", messages:[{role:"system",content:system}, ...messages], temperature:0.7 }),
    signal:AbortSignal.timeout(45_000)
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || "AI xizmatidan javob olishda xatolik.");
  }
  const data = await response.json();
  return data.choices?.[0]?.message?.content || "Hozir javob tayyorlay olmadim.";
}

const server = http.createServer(async (req, res) => {
  securityHeaders(res);
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (req.method === "GET" && url.pathname === "/api/health") return sendJson(res, 200, { ok:true, service:"DOST" });
    if (req.method === "POST" && url.pathname === "/api/chat") {
      if (rateLimited(req)) return sendJson(res, 429, { error:"Juda ko‘p so‘rov yuborildi. Biroz kuting." });
      const data = await readBody(req);
      if (!Array.isArray(data.messages) || data.messages.length === 0) return sendJson(res, 400, { error:"Xabar topilmadi." });
      const messages = data.messages.slice(-12).filter(m => ["user","assistant"].includes(m.role) && typeof m.content === "string").map(m => ({ role:m.role, content:m.content.slice(0,6000) }));
      if (!messages.length || messages[messages.length - 1].role !== "user") return sendJson(res, 400, { error:"Oxirgi xabar foydalanuvchidan bo‘lishi kerak." });
      const query = data.search === false ? "" : messages[messages.length - 1].content;
      const sources = query ? await searchWeb(query).catch(() => []) : [];
      const reply = await askAI(messages, sources);
      return sendJson(res, 200, { reply, sources });
    }
    if (req.method !== "GET" && req.method !== "HEAD") return sendJson(res, 405, { error:"Method not allowed" });
    let pathname;
    try { pathname = decodeURIComponent(url.pathname); } catch { return sendJson(res, 400, { error:"Manzil noto‘g‘ri." }); }
    const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const filePath = resolve(PUBLIC_DIR, relative);
    if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + sep)) return sendJson(res, 403, { error:"Forbidden" });
    let content;
    try { content = await readFile(filePath); }
    catch (error) { if (error.code === "ENOENT" || error.code === "EISDIR") return sendJson(res, 404, { error:"Sahifa topilmadi." }); throw error; }
    res.writeHead(200, { "content-type":MIME[extname(filePath)] || "application/octet-stream", "cache-control":extname(filePath) === ".html" ? "no-cache" : "public, max-age=3600" });
    res.end(req.method === "HEAD" ? undefined : content);
  } catch (error) {
    sendJson(res, error.status || 500, { error:error.message || "Server xatoligi." });
  }
});
server.listen(PORT, "0.0.0.0", () => console.log(`DOST server listening on ${PORT}`));
