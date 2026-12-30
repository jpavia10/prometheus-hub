/* Argus signature: an orbit of explicitly local, allowed photographs.
   Titan coin photos allowed by Joseph override; Midas remains link-only/protected. */
(function () {
  let pics=[],local=null,partial=false,status="opening",epoch=0,ended=false,corePromise;
  const ready=()=>pics.filter(p=>p.im.complete&&p.im.naturalWidth);
  const allowed=()=>{
    try{return !ended&&!document.getElementById("pk-lock")&&(!localStorage.getItem("prometheus.lock.hash")||sessionStorage.getItem("prometheus.lock.open")==="1");}
    catch{return false;}
  };
  const release=()=>{for(const x of pics){x.im.onload=x.im.onerror=null;URL.revokeObjectURL(x.url);}pics=[];};
  const clear=(state)=>{epoch++;release();local=null;partial=false;status=state;api?.refresh();};
  const getCore=()=>corePromise||(corePromise=import("./gallery-core.mjs").catch(e=>{corePromise=null;throw e;}));
  async function readLocal(){
    if(!api)return;
    if(!allowed()){clear("unavailable");return;}
    const token=++epoch, current=()=>token===epoch&&allowed();
    release();local=null;partial=false;status="opening";api.refresh();
    let db=null;
    try{
      const c=await getCore();if(!current())return;
      db=await c.openArchive();if(!current())return;
      const indexed=await c.scanIndex(db,c.MAX_INDEX,current);if(!current())return;
      local=indexed.rows.length;partial=indexed.truncated;status="ready";api.refresh();
      for(const candidate of c.ringCandidates(indexed.rows)){
        if(!current())return;
        const row=await c.readPhoto(db,candidate.key);if(!current())return;
        const thumb=await c.thumbnail(row);if(!current())return;
        if(!thumb)continue;
        const im=new Image(),url=URL.createObjectURL(thumb);
        im.decoding="async";
        const entry={im,url,label:candidate.pillar||""};pics.push(entry);
        im.onload=()=>{if(current())api.refresh();};
        im.onerror=()=>{if(current()){pics=pics.filter(p=>p!==entry);URL.revokeObjectURL(url);api.refresh();}};
        im.src=url;
        api.refresh();
      }
    }catch{if(current())clear("unavailable");}
    finally{db?.close();}
  }
  const syncLock=()=>{if(!allowed())clear("unavailable");else if(status==="unavailable")readLocal();};
  window.addEventListener("argus:changed",readLocal);
  window.addEventListener("pk:lock",syncLock);
  window.addEventListener("storage",e=>{if(e.key===null||e.key==="prometheus.lock.hash"||e.key==="prometheus.lock.open")syncLock();});
  window.addEventListener("pagehide",()=>{ended=true;clear("unavailable");});
  window.addEventListener("pageshow",e=>{if(e.persisted){ended=false;readLocal();}});
  const api=(window.ARGUS_STAGE_MOUNT || PK.stage)({
    label:"Local photos on a turning ring",
    data(){return {local:local===null?"—":partial?"≥"+local:local,prepared:pics.length,slots:Math.min(14,ready().length)};},
    readouts(D){return [{v:D.local,k:"Local album photos"},{v:D.prepared,k:"Prepared thumbnails"},{v:D.slots,k:"On the ring now"}];},
    draw(g, S, I) {
      const w = S.w, h = S.h, cx = w / 2, cy = h / 2, A = S.accent, B = S.accent2, ready = pics.filter((p) => p.im.complete && p.im.naturalWidth);
      if (!ready.length) {                                                                 // the eye
        const px = S.ptr.on ? S.ptr.x : cx + Math.cos(S.t * 0.7) * 40, py = S.ptr.on ? S.ptr.y : cy + Math.sin(S.t * 0.9) * 16, dx = I.clamp((px - cx) / w, -0.5, 0.5) * 60, dy = I.clamp((py - cy) / h, -0.5, 0.5) * 30, R = Math.min(w, h) * 0.3;
        g.save(); g.beginPath(); g.ellipse(cx, cy, R * 1.6, R * 0.82, 0, 0, Math.PI * 2); g.clip(); I.halo(g, cx, cy, R * 1.8, B, 0.4);
        const iris = g.createRadialGradient(cx + dx, cy + dy, R * 0.12, cx + dx, cy + dy, R * 0.62); iris.addColorStop(0, I.rgba(A, 1)); iris.addColorStop(0.6, I.rgba(B, 0.75)); iris.addColorStop(1, I.rgba(B, 0)); g.fillStyle = iris; g.beginPath(); g.arc(cx + dx, cy + dy, R * 0.62, 0, Math.PI * 2); g.fill();
        for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; I.line(g, cx + dx + Math.cos(a) * R * 0.2, cy + dy + Math.sin(a) * R * 0.2, cx + dx + Math.cos(a) * R * 0.55, cy + dy + Math.sin(a) * R * 0.55, "#ffffff", 0.8, 0.18); }
        I.dot(g, cx + dx, cy + dy, R * 0.18, "#03040b"); I.dot(g, cx + dx - R * 0.07, cy + dy - R * 0.08, R * 0.05, "#ffffff", 0.9); g.restore();
        g.beginPath(); g.ellipse(cx, cy, R * 1.6, R * 0.82, 0, 0, Math.PI * 2); I.glow(g, A, 14); g.strokeStyle = I.rgba(A, 0.8); g.lineWidth = 1.5; g.stroke(); I.noGlow(g);
        I.text(g, status==="opening" ? "Opening the album…" : status==="unavailable" ? "Local album unavailable" : local ? "No preview-ready photographs" : "No pictures here yet: add one below", cx, h - 16, { size: 10.5, align: "center", color: "#dfe6f5", alpha: 0.8 }); return; }
      const N = Math.min(14, ready.length), R = Math.min(w * 0.4, 300), spin = S.still ? 0.35 : S.t * 0.28, size0 = Math.min(h * 0.5, 120);
      I.halo(g, cx, cy, w * 0.55, A, 0.22); g.beginPath(); g.ellipse(cx, cy + 6, R, R * 0.2, 0, 0, Math.PI * 2); g.strokeStyle = I.rgba(A, 0.25); g.lineWidth = 1; g.stroke();
      const slots = Array.from({ length: N }, (_, i) => { const a = spin + i / N * Math.PI * 2, turn = Math.floor((a + Math.PI) / (Math.PI * 2)), p = ready[(i + turn * N) % ready.length];   // a slot takes the next picture each time it passes behind
        return { p, x: cx + Math.sin(a) * R, y: cy + Math.cos(a) * R * 0.2, z: Math.cos(a) }; }).sort((a, b) => a.z - b.z);
      slots.forEach((it, k) => { const front = k === slots.length - 1, s = 0.38 + 0.62 * (it.z + 1) / 2, size = size0 * s, y = it.y - size * 0.25;
        g.save(); g.globalAlpha = 0.3 + 0.7 * (it.z + 1) / 2; g.beginPath(); g.arc(it.x, y, size / 2, 0, Math.PI * 2); g.clip(); try { g.drawImage(it.p.im, it.x - size / 2, y - size / 2, size, size); } catch (e) { /* not decoded */ } g.restore();
        if (front) { I.glow(g, A, 20); I.arc(g, it.x, y, size / 2 + 3, 0, Math.PI * 2, A, 2, 0.95); I.noGlow(g); I.text(g, I.fit(g, it.p.label, w - 40, 12, 500), cx, h - 16, { size: 12, align: "center" }); } });
    },
  });
  readLocal();
})();
