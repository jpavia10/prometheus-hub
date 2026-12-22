(function () { "use strict"; const A = window.ACADEMIA; const q=new URLSearchParams(location.search); let have=+(q.get('have')||0); window.__have=(n)=>{have=n};
A.bridge=()=>({n:12,have}); A.justClosed=()=>true; A.crossed=()=>{}; A.openBridge=()=>{};
A.place = (scene) => PK.place({ scene, now: () => ({ kicker: "k", title: "Today's five minutes", action: "Go", go() {} }), shelves: () => [], desk: { title: "Your own exercises", note: "" } }); })();
