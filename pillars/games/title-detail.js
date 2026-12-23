/* A game's journal (rebuilt 22 Dec 2026, second room). The gold button "Open its journal" lands here: the game's name, one line to
   write, and your entries newest first. It opens inside the arcade's tools (not a pop-up), so the room stays above it and the rest of
   the tools step aside until you go back. The canonical backlog (prometheus.games.backlog, title-notes.js) stays the only note store;
   every change can be undone. What you once said privately about a game is never shown by default (round 2, 23 Dec 2026): it stays
   stored, and shows only when you open More and tap "Private note"; it hides again when you leave the journal or reload. */
(function(root){
"use strict";
const N=root.LudusNotes,D=root.GAMES_DATA;
if(!N||!D)return;
const $=(id)=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(label,fn,cls="btn quiet small")=>{const b=el("button",label,cls);b.type="button";b.onclick=fn;return b;};
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const when=(iso)=>{if(!iso)return "";const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso),d=m?new Date(+m[1],m[2]-1,+m[3]):new Date(iso);if(isNaN(d))return "";const t=new Date();const same=d.toDateString()===t.toDateString();return same?"Today":`${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;};
const ST={playing:"Playing",preloaded:"Preloaded",finished:"Finished",dropped:"Dropped",wishlist:"Wishlist",unknown:"In the mix"};
const SHOW=5;
let box=null,ref=null,writer=null,onChange=()=>{},busy=false,fresh=null,undo=null,showAll=false,secret=null;
const hueOf=(t)=>{let x=0;for(const c of String(t))x=(x*31+c.charCodeAt(0))%997;return (x*47)%360;};   // the cabinet's own colour (app.js)
const span=(a,b)=>{const A=when(a),B=when(b);if(!A)return "";if(!B||A===B)return `You talked about it on ${A}`;const ya=A.slice(-4);return `You talked about it from ${B.endsWith(ya)?A.slice(0,-5):A} to ${B}`;};

function state(){return writer?writer.read():{ok:false,error:"Your journal can't be read on this device.",rows:[]};}
function status(s,undoFn){const st=$("gd-status");st.replaceChildren(el("span",s));undo=undoFn||null;if(undoFn)st.append(button("Undo",async()=>{const u=undo;undo=null;if(u)await u();}, "btn quiet small gd-undo"));}
function dirty(){return [...box.querySelectorAll("textarea")].some(t=>t.value!==t.defaultValue);}
function confirmDiscard(){return !dirty()||confirm("Leave without saving what you wrote?");}
function id(){return typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");}
const told=()=>{try{root.dispatchEvent(new Event("pk:store"));}catch(_){}};   // the room's card reads the journal again
const stamp=(r)=>r.progressAt||r.at||"";

function ensure(){
 if(box)return;
 box=el("section",undefined,"gd-journal");box.id="gd-journal";box.hidden=true;box.setAttribute("aria-labelledby","gd-title");
 box.innerHTML=
  '<header class="gd-hero"><div class="gd-marquee"><p class="gd-kicker" id="gd-kicker"></p></div><h2 id="gd-title" tabindex="-1"></h2></header>'+
  '<form id="gd-add" class="gd-write"><label for="gd-new">Add to your journal</label>'+
   '<textarea id="gd-new" required maxlength="200" rows="2" placeholder="Where you stopped, a goal, what&#8217;s next"></textarea>'+
   '<div class="gd-acts"><button type="submit" class="place-go gd-save">Add it</button><button type="button" class="place-also" id="gd-close">Back to the arcade</button></div></form>'+
  '<p id="gd-status" role="status" aria-live="polite"></p>'+
  '<div id="gd-notes" class="gd-entries"></div>'+
  '<section class="gd-about" aria-labelledby="gd-about-h"><h3 id="gd-about-h">About this game</h3><p id="gd-meta" class="gd-meta"></p><p id="gd-context"></p><p id="gd-quote" class="gd-quote"></p></section>'+
  '<details class="place-more gd-more"><summary><b>More</b><span>A link to this journal, notes you wrote before</span></summary>'+
   '<div class="gd-more-body"><button class="btn quiet small" type="button" id="gd-copy-link">Copy a link to this journal</button>'+
   '<div id="gd-private" class="gd-private" hidden><button class="btn quiet small" type="button" id="gd-private-btn" aria-expanded="false">Private note</button><p id="gd-private-text" class="gd-quote" hidden></p></div>'+
   '<p class="gd-note" id="gd-launch">Ludus doesn&#8217;t start games: play it on its own device.</p>'+
   '<h3>Add a note you wrote earlier</h3><p class="gd-note">Notes from your queue that aren&#8217;t tied to a game. Only the one you pick moves here; its words stay as they are.</p>'+
   '<label>Your earlier note<select id="gd-legacy"></select></label><button class="btn quiet small" type="button" id="gd-attach">Add it to this journal</button></div></details>';
 const app=document.getElementById("app");(app||document.body).prepend(box);
 $("gd-close").onclick=()=>close(true);
 box.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();close(true);}});
 $("gd-private-btn").onclick=()=>{const t=$("gd-private-text"),b=$("gd-private-btn"),show=t.hidden;t.hidden=!show;b.setAttribute("aria-expanded",String(show));b.textContent=show?"Hide private note":"Private note";
  t.textContent=show&&secret?secret:"";};
 $("gd-copy-link").onclick=async()=>{try{await navigator.clipboard.writeText(location.href);status("Link copied.");}catch{status("Copy the link from the address bar.");}};
 $("gd-add").onsubmit=async e=>{e.preventDefault();const s=state();if(!s.ok)return status(s.error);
  const t=$("gd-new"),note=t.value.trim();if(!note)return;
  const nid=id(),r=await write(s,{kind:"add",id:nid,title:N.TITLES[ref],note,at:new Date().toISOString(),gameRef:ref});
  if(!r)return;
  t.value="";t.defaultValue="";fresh=nid;render();
  status("Added to your journal.",async()=>{const s2=state(),row=s2.ok&&s2.rows.find(x=>x.id===nid);if(!row)return status("That entry has already changed.");
   if(await write(s2,{kind:"remove",id:nid,expectedRow:JSON.stringify(row)})){t.value=note;t.defaultValue="";render();status("Taken back. Your words are in the box again.");}});
 };
 $("gd-attach").onclick=async()=>{const s=state();if(!s.ok)return status(s.error);const r=s.rows.find(x=>x.id===$("gd-legacy").value);
  if(!r||r.gameRef)return status("Pick one of your earlier notes.");
  if(await write(s,{kind:"attach",id:r.id,gameRef:ref,expectedRow:JSON.stringify(r)})){fresh=r.id;render();
   status("Moved into this journal.",()=>revert(r.id,r));}
 };
}
async function write(s,cmd){
 if(busy||!writer)return null;busy=true;
 const controls=[...box.querySelectorAll("button,textarea,select")].map(e=>[e,e.disabled]);controls.forEach(([e])=>e.disabled=true);
 try{const r=await writer.apply(s.raw,cmd);if(!r.ok){status(r.error);return null;}onChange();told();return r;}
 catch(e){status(e.message);return null;}finally{busy=false;controls.forEach(([e,disabled])=>{if(e.isConnected)e.disabled=disabled;});}
}
/* put back exactly the row a change replaced, if nothing has touched it since */
async function revert(rowId,before){const s=state(),now=s.ok&&s.rows.find(x=>x.id===rowId);if(!now)return status("That entry has already changed.");
 if(await write(s,{kind:"revert",id:rowId,expectedRow:JSON.stringify(now),row:before})){render();status("Put back as it was.");}}

function entry(s,row){
 const a=el("article",undefined,"gd-entry"+(row.id===fresh?" is-new":"")+(row.archived?" is-away":""));
 a.append(el("time",when(row.at)||"Earlier"),el("p",row.note||"(no words)","gd-text"));
 if(row.progress)a.append(el("p",row.progress,"gd-progress"));
 if(row.archived){a.append(button("Bring it back",async()=>{if(await write(s,{kind:"restore",id:row.id,expectedRow:JSON.stringify(row)})){render();status("Back in your journal.",()=>revert(row.id,row));}}));return a;}
 const more=el("details",undefined,"gd-edit"),sum=el("summary",row.progress?"Update where you are":"Add where you are");more.append(sum);
 const form=el("form",undefined,"gd-form"),label=el("label","Where you are now"),input=el("textarea");input.rows=3;input.maxLength=1200;input.defaultValue=typeof row.progress==="string"?row.progress:"";input.value=input.defaultValue;label.append(input);
 const save=el("button","Save","btn small");save.type="submit";save.disabled=!navigator.locks;
 form.append(label,save);
 form.onsubmit=async e=>{e.preventDefault();if(await write(s,{kind:"progress",id:row.id,gameRef:ref,expectedRow:JSON.stringify(row),progress:input.value,at:new Date().toISOString()})){fresh=row.id;render();status("Saved.",()=>revert(row.id,row));}};
 more.append(form,button("Put this entry away",async()=>{if(await write(s,{kind:"archive",id:row.id,expectedRow:JSON.stringify(row)})){render();status("Put away. It's kept, folded at the bottom.",()=>revert(row.id,row));}}));
 a.append(more);return a;
}
function render(){
 const s=state(),list=$("gd-notes");list.replaceChildren();
 const select=$("gd-legacy");select.replaceChildren();
 $("gd-add").querySelector("button[type=submit]").disabled=!s.ok||!navigator.locks;
 $("gd-attach").disabled=true;
 if(!s.ok){list.append(el("p",s.error,"gd-note"));return;}
 const mine=s.rows.filter(r=>r.gameRef===ref),live=mine.filter(r=>!r.archived).map((r,k)=>[r,k]).sort((x,y)=>String(stamp(y[0])).localeCompare(String(stamp(x[0])))||y[1]-x[1]).map(x=>x[0]),away=mine.filter(r=>r.archived);
 if(!live.length)list.append(el("p","Your entries will gather here, newest on top.","gd-note"));
 const shown=showAll?live:live.slice(0,SHOW);
 for(const row of shown)list.append(entry(s,row));
 if(live.length>shown.length)list.append(button(`Show ${live.length-shown.length} older`,()=>{showAll=true;render();}));
 if(away.length){const d=el("details",undefined,"gd-away");d.append(el("summary",`${away.length} put away`));for(const row of away)d.append(entry(s,row));list.append(d);}
 for(const row of s.rows.filter(r=>!r.gameRef&&!r.archived)){const o=el("option",row.title+" · "+String(row.note||"").slice(0,80));o.value=row.id;select.append(o);}
 $("gd-attach").disabled=!select.options.length||!navigator.locks;
 if(!select.options.length){select.append(el("option","None waiting"));select.disabled=true;}else select.disabled=false;
}
function about(g){
 $("gd-kicker").textContent=[ST[g.status]||"Your journal",g.coopDad?"with Dad":null,(g.platforms||[]).join(", ")||null].filter(Boolean).join(" · ");
 $("gd-meta").textContent=g.firstMention?span(g.firstMention,g.lastMention):"";
 box.style.setProperty("--gd-hue",String(hueOf(g.title)));
 $("gd-context").textContent=g.note||"";
 const q=$("gd-quote");
 if(g.hisTake&&!g.takePrivate){q.hidden=false;q.textContent=`“${g.hisTake}”`+(g.takeDate?` (${when(g.takeDate)})`:"");}else q.hidden=true;
 hidePrivate(g.hisTake&&g.takePrivate?`“${g.hisTake}”`:null);
}
/* the private remark: kept out of the page until asked for, and out again when the journal closes */
function hidePrivate(next){secret=next;const t=$("gd-private-text"),b=$("gd-private-btn");t.hidden=true;t.textContent="";b.textContent="Private note";b.setAttribute("aria-expanded","false");$("gd-private").hidden=!secret;}
function open(next,fromHash=false){
 if(!N.validRef(next))return false;
 const g=D.games.find(g=>N.refFor(g.title)===next);if(!g)return false;
 ensure();
 if(!box.hidden&&ref!==next){if(busy){status("Still saving.");return false;}if(!confirmDiscard()){restoreHash();return false;}}
 if(box.hidden||ref!==next){ref=next;fresh=null;showAll=false;
  $("gd-title").textContent=g.title;about(g);
  $("gd-new").value="";$("gd-new").defaultValue="";status("");render();}
 box.hidden=false;document.body.classList.add("ludus-in-journal");
 if(!fromHash||location.hash!==titleHash())history.replaceState(null,"",location.pathname+location.search+titleHash());
 land();
 return true;
}
/* land with the game's name and the box to write in under the bar; the page above can still settle for a moment (the shelves' art,
   the scene), so it is put right again until you touch, scroll or type */
function land(){let moved=false;const stop=()=>{moved=true;};["pointerdown","wheel","touchstart","keydown"].forEach(t=>addEventListener(t,stop,{once:true,passive:true,capture:true}));
 const go=()=>{if(moved||box.hidden)return;const bar=document.querySelector(".bar"),top=bar?Math.max(0,bar.getBoundingClientRect().bottom):56;const y=box.getBoundingClientRect().top+scrollY-top-10;if(Math.abs(y-scrollY)>2)scrollTo({top:y,behavior:"instant"});};
 requestAnimationFrame(()=>{go();$("gd-title").focus({preventScroll:true});});[350,900,1800].forEach(ms=>setTimeout(go,ms));}
function titleHash(){return "#game="+encodeURIComponent(ref);}
function restoreHash(){if(ref)history.replaceState(null,"",location.pathname+location.search+titleHash());}
function close(toRoom){
 if(!box||box.hidden)return true;
 if(busy){status("Still saving.");return false;}
 if(!confirmDiscard()){restoreHash();return false;}
 const old=ref;box.hidden=true;document.body.classList.remove("ludus-in-journal");ref=null;fresh=null;undo=null;
 $("gd-new").value="";$("gd-new").defaultValue="";$("gd-notes").replaceChildren();$("gd-legacy").replaceChildren();hidePrivate(null);
 if(location.hash==="#game="+encodeURIComponent(old))history.replaceState(null,"",location.pathname+location.search);
 if(toRoom){try{if(root.LUDUS_ROOM_PICK)root.LUDUS_ROOM_PICK(N.TITLES[old]);}catch(_){}const c=document.querySelector("[data-place-now]");if(c)c.scrollIntoView({block:"center"});else scrollTo(0,0);}
 return true;
}
function openHash(){const m=/^#game=([^&]+)$/.exec(location.hash);if(!m){if(box&&!box.hidden)close(false);return;}try{if(!open(decodeURIComponent(m[1]),true)&&box&&!box.hidden)restoreHash();}catch{if(box&&!box.hidden)restoreHash();}}
/* the newest open entry for a title, for the room's card */
function latest(title){const r=N.refFor(title);if(!r)return null;const s=state();if(!s.ok)return null;const rows=s.rows.filter(x=>x.gameRef===r&&!x.archived);if(!rows.length)return null;return rows.map((x,k)=>[x,k]).sort((a,b)=>String(stamp(b[0])).localeCompare(String(stamp(a[0])))||b[1]-a[1])[0][0];}
root.LudusTitleDesk=Object.freeze({open,close:()=>close(true),latest,when,connect(fn,sharedWriter){onChange=fn;writer=sharedWriter||null;openHash();window.addEventListener("hashchange",openHash);}});
})(globalThis);
