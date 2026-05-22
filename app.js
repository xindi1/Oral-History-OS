const KEY="oral_history_os_v1";
let state=load();
const $=id=>document.getElementById(id);
const today=()=>new Date().toISOString().slice(0,10);
const timeNow=()=>new Date().toTimeString().slice(0,5);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{recordings:[],nodes:[],theme:"light"}}catch{return{recordings:[],nodes:[],theme:"light"}}}
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function esc(str){return String(str??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
function splitTags(v){return String(v||"").split(",").map(x=>x.trim()).filter(Boolean)}
document.addEventListener("DOMContentLoaded",()=>{
 document.documentElement.dataset.theme=state.theme||"light";
 $("recordingDate").value=today(); $("recordingTime").value=timeNow();
 bind(); renderAll();
 if("serviceWorker" in navigator) navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
});
function bind(){
 document.querySelectorAll(".tab").forEach(btn=>btn.onclick=()=>{document.querySelectorAll(".tab").forEach(b=>b.classList.remove("active"));document.querySelectorAll(".panel").forEach(p=>p.classList.remove("active"));btn.classList.add("active");$(btn.dataset.tab).classList.add("active");renderAll()});
 $("themeBtn").onclick=()=>{state.theme=state.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=state.theme;save()};
 $("audioFile").onchange=e=>{const f=e.target.files?.[0];$("audioFileLabel").textContent=f?f.name:"Optional — preserve original separately"};
 $("saveRecordingBtn").onclick=saveRecording; $("saveNodeBtn").onclick=saveNode; $("search").oninput=renderNodes;
 $("exportBtn").onclick=exportData; $("importFile").onchange=importData; $("copyBtn").onclick=copySummary;
 $("resetBtn").onclick=()=>{if(confirm("Reset all Oral History OS data on this device?")){state={recordings:[],nodes:[],theme:state.theme||"light"};save();renderAll()}};
}
function saveRecording(){
 const title=$("recordingTitle").value.trim(), person=$("person").value.trim();
 if(!title&&!person){alert("Add at least a title or person.");return}
 const file=$("audioFile").files?.[0];
 state.recordings.unshift({id:uid(),title:title||`${person} recording`,person,location:$("location").value.trim(),date:$("recordingDate").value||today(),time:$("recordingTime").value||timeNow(),audioFileName:file?file.name:"",context:$("context").value.trim(),transcript:$("transcript").value.trim(),createdAt:new Date().toISOString()});
 ["recordingTitle","person","location","context","transcript"].forEach(id=>$(id).value="");
 $("recordingDate").value=today();$("recordingTime").value=timeNow();$("audioFile").value="";$("audioFileLabel").textContent="Optional — preserve original separately";
 save();renderAll();
}
function saveNode(){
 const title=$("nodeTitle").value.trim(); if(!title){alert("Add a story node title.");return}
 const recordingId=$("nodeRecording").value||"", rec=state.recordings.find(r=>r.id===recordingId);
 state.nodes.unshift({id:uid(),recordingId,recordingTitle:rec?rec.title:"",person:rec?rec.person:"",location:rec?rec.location:"",date:rec?rec.date:today(),title,era:$("era").value.trim(),summary:$("summary").value.trim(),insight:$("insight").value.trim(),themes:splitTags($("themes").value),archetypes:splitTags($("archetypes").value),createdAt:new Date().toISOString()});
 ["nodeTitle","era","summary","insight","themes","archetypes"].forEach(id=>$(id).value="");
 save();renderAll();
}
function renderAll(){ $("recordingCount").textContent=state.recordings.length; $("nodeCount").textContent=state.nodes.length; $("themeCount").textContent=uniqueFlat(state.nodes.map(n=>n.themes)).length; renderRecordingSelect(); renderRecentRecordings(); renderNodes(); renderConstellation() }
function renderRecordingSelect(){ $("nodeRecording").innerHTML=`<option value="">No linked recording</option>`+state.recordings.map(r=>`<option value="${esc(r.id)}">${esc(r.title)} — ${esc(r.person||"Unknown")}</option>`).join("") }
function renderRecentRecordings(){
 const list=$("recentRecordings"); if(!state.recordings.length){list.innerHTML=`<div class="empty">No recordings saved yet.</div>`;return}
 list.innerHTML=state.recordings.slice(0,6).map(r=>`<div class="item"><h3>${esc(r.title)}</h3><p class="muted">${esc(r.person||"Unknown person")} · ${esc(r.date)} ${esc(r.time||"")}</p>${r.location?`<p>${esc(r.location)}</p>`:""}${r.audioFileName?`<div class="meta"><span class="pill">Audio: ${esc(r.audioFileName)}</span></div>`:""}${r.context?`<p>${esc(r.context)}</p>`:""}<div class="actions"><button onclick="prefillNode('${r.id}')">Create node from this</button><button onclick="deleteRecording('${r.id}')">Delete</button></div></div>`).join("");
}
function prefillNode(id){document.querySelector('[data-tab="capture"]').click();$("nodeRecording").value=id;$("nodeTitle").focus()} window.prefillNode=prefillNode;
function deleteRecording(id){if(!confirm("Delete this recording metadata? Story nodes will remain."))return;state.recordings=state.recordings.filter(r=>r.id!==id);save();renderAll()} window.deleteRecording=deleteRecording;
function renderNodes(){
 const q=($("search")?.value||"").toLowerCase(); let nodes=state.nodes;
 if(q) nodes=nodes.filter(n=>[n.title,n.person,n.location,n.era,n.summary,n.insight,n.recordingTitle,...(n.themes||[]),...(n.archetypes||[])].join(" ").toLowerCase().includes(q));
 const list=$("nodeList"); if(!nodes.length){list.innerHTML=`<div class="empty">No story nodes match yet.</div>`;return}
 list.innerHTML=nodes.map(n=>`<div class="item"><h3>${esc(n.title)}</h3><p class="muted">${esc(n.person||"Unknown")} · ${esc(n.era||n.date||"")}</p>${n.recordingTitle?`<p><strong>Source:</strong> ${esc(n.recordingTitle)}</p>`:""}${n.summary?`<p>${esc(n.summary)}</p>`:""}${n.insight?`<p><strong>Insight:</strong> ${esc(n.insight)}</p>`:""}<div class="meta">${(n.themes||[]).map(t=>`<span class="pill">#${esc(t)}</span>`).join("")}${(n.archetypes||[]).map(a=>`<span class="pill">${esc(a)}</span>`).join("")}</div><div class="actions"><button onclick="deleteNode('${n.id}')">Delete</button></div></div>`).join("");
}
function deleteNode(id){if(!confirm("Delete this story node?"))return;state.nodes=state.nodes.filter(n=>n.id!==id);save();renderAll()} window.deleteNode=deleteNode;
function uniqueFlat(arrays){return [...new Set(arrays.flat().filter(Boolean).map(x=>x.trim()))]}
function counts(items){const m={};items.filter(Boolean).forEach(i=>{const k=i.trim();m[k]=(m[k]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])}
function renderConstellation(){
 const themes=counts(state.nodes.flatMap(n=>n.themes||[])), archetypes=counts(state.nodes.flatMap(n=>n.archetypes||[])), people=counts([...state.recordings.map(r=>r.person),...state.nodes.map(n=>n.person)]);
 $("themesList").innerHTML=themes.length?themes.map(([k,v])=>`<span class="chip">#${esc(k)} · ${v}</span>`).join(""):`<div class="empty">No themes yet.</div>`;
 $("archetypeList").innerHTML=archetypes.length?archetypes.map(([k,v])=>`<span class="chip">${esc(k)} · ${v}</span>`).join(""):`<div class="empty">No archetypes yet.</div>`;
 $("peopleList").innerHTML=people.length?people.map(([k,v])=>`<span class="chip">${esc(k)} · ${v}</span>`).join(""):`<div class="empty">No people yet.</div>`;
}
function exportData(){const payload={app:"Oral History OS v1",exportedAt:new Date().toISOString(),note:"Audio files are not embedded. Preserve originals separately.",state};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`oral-history-os-${today()}.json`;a.click();URL.revokeObjectURL(a.href)}
function importData(e){const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const p=JSON.parse(reader.result);state=p.state||p;if(!state.recordings)state.recordings=[];if(!state.nodes)state.nodes=[];if(!state.theme)state.theme="light";save();document.documentElement.dataset.theme=state.theme;renderAll()}catch{alert("Invalid JSON file.")}e.target.value=""};reader.readAsText(file)}
async function copySummary(){const summary=["Oral History OS Summary",`Recordings: ${state.recordings.length}`,`Story Nodes: ${state.nodes.length}`,"","Recent Nodes:",...state.nodes.slice(0,10).map(n=>`- ${n.title} (${n.person||"Unknown"}): ${n.insight||n.summary||""}`)].join("\\n");try{await navigator.clipboard.writeText(summary);alert("Summary copied.")}catch{alert(summary)}}
