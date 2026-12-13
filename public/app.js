const $ = (id) => document.getElementById(id);
const messagesEl = $("messages"), form = $("chat-form"), input = $("prompt"), send = $("send");
const historyKey = "dost-chat-v1";
let history = [];
try { history = JSON.parse(localStorage.getItem(historyKey) || "[]"); if (!Array.isArray(history)) history = []; } catch { history = []; }
function save(){ try { localStorage.setItem(historyKey, JSON.stringify(history.slice(-60))); } catch {} }
function render(){
  messagesEl.innerHTML = '<div class="message-list" id="message-list"></div>';
  const list = $("message-list");
  for (const item of history) addMessage(item.role, item.content, item.sources || [], list);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  if (!history.length) showWelcome();
}
function showWelcome(){
  messagesEl.innerHTML = '<div class="welcome" id="welcome"><div class="welcome-icon">✦</div><p class="eyebrow">SALOM, MEN DOSTMAN</p><h1>Bugun nima haqida<br><em>suhbatlashamiz?</em></h1><p class="welcome-copy">Savolingni ber, fikr almashamiz yoki internetdan kerakli ma’lumotni topamiz.</p><div class="suggestions"><button data-prompt="O‘zing haqingda gapirib ber">✦ O‘zing haqingda</button><button data-prompt="Bugungi muhim yangiliklarni qisqacha ayt">◷ Yangiliklar</button><button data-prompt="Menga yangi narsani o‘rgat">⌁ Biror narsa o‘rgat</button></div></div>';
}
function addMessage(role, content, sources=[], target=$("message-list")){
  const row=document.createElement("div"); row.className="msg "+(role==="user"?"user":"assistant");
  const avatar=document.createElement("div"); avatar.className="avatar"; avatar.textContent=role==="user"?"S":"D";
  const bubble=document.createElement("div"); bubble.className="bubble"; bubble.textContent=content;
  if(sources.length){const box=document.createElement("div");box.className="sources";box.textContent="Foydalanilgan manbalar:";for(const s of sources){const a=document.createElement("a");try { const u=new URL(s.url); if (!["http:","https:"].includes(u.protocol)) continue; a.href=u.href; } catch { continue; } a.target="_blank";a.rel="noopener noreferrer";a.textContent="↗ "+s.title;a.append(document.createTextNode(""));box.append(a)}bubble.append(box)}
  row.append(avatar,bubble);target.append(row);messagesEl.scrollTop=messagesEl.scrollHeight;return bubble;
}
function newChat(){history=[];save();showWelcome();input.focus()}
$("new-chat").addEventListener("click",newChat);
$("clear-chat").addEventListener("click",()=>{if(confirm("Suhbat tarixini tozalaysizmi?"))newChat()});
$("menu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
document.querySelector(".sidebar").id="sidebar";
messagesEl.addEventListener("click",e=>{const b=e.target.closest("[data-prompt]");if(b){input.value=b.dataset.prompt;form.requestSubmit()}});
input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,150)+"px"});
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();form.requestSubmit()}});
form.addEventListener("submit",async e=>{
  e.preventDefault();const text=input.value.trim();if(!text||send.disabled)return;
  if(!history.length)messagesEl.innerHTML='<div class="message-list" id="message-list"></div>';
  history.push({role:"user",content:text});addMessage("user",text);save();input.value="";input.style.height="auto";send.disabled=true;
  const pending=addMessage("assistant","DOST o‘ylayapti…");pending.classList.add("typing");
  try{
    const response=await fetch("/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({messages:history.slice(-12).map(({role,content})=>({role,content})),search:$("web-toggle").checked})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||"Xatolik yuz berdi.");
    pending.classList.remove("typing");pending.textContent=data.reply;
    if(data.sources?.length){const box=document.createElement("div");box.className="sources";box.textContent="Manbalar:";for(const s of data.sources){const a=document.createElement("a");try { const u=new URL(s.url); if (!["http:","https:"].includes(u.protocol)) continue; a.href=u.href; } catch { continue; } a.target="_blank";a.rel="noopener noreferrer";a.textContent="↗ "+s.title;box.append(a)}pending.append(box)}
    history.push({role:"assistant",content:data.reply,sources:data.sources||[]});save();
  }catch(err){pending.classList.remove("typing");pending.classList.add("error");pending.textContent="Xatolik: "+err.message}
  finally{send.disabled=false;input.focus()}
});
render();