import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { laws } from "./public/laws.js";
const PORT=Number(process.env.PORT||3000), PUBLIC_DIR=resolve(process.cwd(),"public");
const MIME={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8"};
function json(res,status,data){res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(JSON.stringify(data));}
function normalize(s){return String(s||"").toLocaleLowerCase("uz").replace(/[ʻ’‘'"`.,!?;:()\[\]{}]/g," ").replace(/\s+/g," ").trim();}
function scoreLaw(q,law){const terms=normalize(q).split(" ").filter(x=>x.length>2), hay=normalize([law.title,law.category,law.summary,law.keywords].join(" "));return terms.reduce((n,t)=>n+(hay.includes(t)?(law.title.toLocaleLowerCase("uz").includes(t)?4:1):0),0);}
function answer(q){const query=normalize(q);if(!query)return {reply:"Savolingizni yozing. Masalan: “Mehnat kodeksida ta’til qanday beriladi?”",laws:[]};
 const ranked=laws.map(l=>({...l,score:scoreLaw(query,l)})).sort((a,b)=>b.score-a.score).filter(x=>x.score>0).slice(0,4);
 if(!ranked.length)return {reply:"Bu savol bo‘yicha 40 ta huquqiy hujjat ro‘yxatidan aniq mos mavzu topilmadi. Qonun nomi yoki mavzuni aniqroq yozing. Rasmiy va amaldagi matnni LexUZ’dan tekshirish kerak.",laws:[]};
 const parts=ranked.map((l,i)=>`${i+1}. ${l.title}\nSoha: ${l.category}\nSodda tushuntirish: ${l.summary}\nMisol: ${l.example}\nRasmiy matn: ${l.source}`);
 return {reply:"Savolingizga mos hujjatlar bo‘yicha qisqa ma’lumot:\n\n"+parts.join("\n\n")+"\n\nEslatma: bu o‘quv ma’lumoti, individual yuridik xulosa emas. Aniq modda, istisno yoki jazo masalasida LexUZ’dagi amaldagi tahrirni tekshiring.",laws:ranked.map(({id,title,category,source})=>({id,title,category,source}))};
}
const server=http.createServer(async(req,res)=>{res.setHeader("x-content-type-options","nosniff");res.setHeader("referrer-policy","strict-origin-when-cross-origin");res.setHeader("x-frame-options","DENY");res.setHeader("content-security-policy","default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'self'; frame-ancestors 'none'");
try{const u=new URL(req.url,`http://${req.headers.host||"localhost"}`);
if(req.method==="GET"&&u.pathname==="/api/health")return json(res,200,{ok:true,service:"DOST HUQUQ",laws:laws.length});
if(req.method==="GET"&&u.pathname==="/api/laws")return json(res,200,{laws});
if(req.method==="POST"&&u.pathname==="/api/chat"){let raw="";for await(const c of req){raw+=c;if(raw.length>10000)return json(res,413,{error:"So‘rov juda katta."});}let data;try{data=JSON.parse(raw||"{}")}catch{return json(res,400,{error:"So‘rov formati noto‘g‘ri."})}return json(res,200,answer(data.message));}
if(req.method!=="GET"&&req.method!=="HEAD")return json(res,405,{error:"Method not allowed"});
let path;try{path=decodeURIComponent(u.pathname)}catch{return json(res,400,{error:"Manzil noto‘g‘ri."})}const file=resolve(PUBLIC_DIR,path==="/"?"index.html":path.replace(/^\/+/, ""));if(file!==PUBLIC_DIR&&!file.startsWith(PUBLIC_DIR+sep))return json(res,403,{error:"Forbidden"});try{const body=await readFile(file);res.writeHead(200,{"content-type":MIME[extname(file)]||"application/octet-stream","cache-control":extname(file)===".html"?"no-cache":"public, max-age=3600"});res.end(req.method==="HEAD"?undefined:body)}catch{return json(res,404,{error:"Sahifa topilmadi."})}
}catch(e){json(res,500,{error:"Server xatoligi."})}});
server.listen(PORT,"0.0.0.0",()=>console.log(`DOST HUQUQ listening on ${PORT}; ${laws.length} laws loaded`));
