/* fort125: Phone fullscreen & responsive thin-strip fix regression tests */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("fort125: index.html includes mobile fullscreen PWA meta tags and viewport-fit=cover", () => {
  const html = fs.readFileSync("pillars/mythos/fort/index.html", "utf8");
  assert.match(html, /viewport-fit=cover/, "viewport-fit=cover preserved");
  assert.match(html, /name="mobile-web-app-capable"\s+content="yes"/, "mobile-web-app-capable enabled");
  assert.match(html, /name="apple-mobile-web-app-capable"\s+content="yes"/, "apple-mobile-web-app-capable enabled");
  assert.match(html, /name="apple-mobile-web-app-status-bar-style"\s+content="black-translucent"/, "translucent status bar set");
});

test("fort125: fort.css uses 100dvh fullscreen canvas and prevents phone landscape / compact portrait thin-strip squeeze", () => {
  const css = fs.readFileSync("pillars/mythos/fort/fort.css", "utf8");
  assert.match(css, /html,body\{[^}]*height:100dvh/, "html,body uses 100dvh");
  assert.match(css, /#view\{[^}]*width:100vw;height:100dvh/, "#view canvas uses 100vw x 100dvh");
  assert.match(css, /--safe-l:env\(safe-area-inset-left,0px\)/, "safe-area-inset-left defined for landscape notches");
  assert.match(css, /--safe-r:env\(safe-area-inset-right,0px\)/, "safe-area-inset-right defined for landscape notches");
  assert.match(css, /@media\(max-height:560px\)\{[\s\S]*#tray\.menu\{height:min\(196px,36dvh\)\}/, "short/landscape viewport caps build tray to 36dvh (<=196px)");
  assert.match(css, /body\[data-mode=build\] #pills\{display:none\}/, "short viewport hides non-essential pills during build mode to prevent thin-strip squeeze");
  assert.match(css, /@media\(max-width:759px\) and \(max-height:740px\)\{#tray\.menu\{height:min\(260px,38dvh\)\}\}/, "compact portrait phones cap tray at 38dvh");
  // Ensure old broken 264px / calc(100dvh - 110px) rule is gone
  assert.doesNotMatch(css, /height:min\(264px,calc\(100dvh - 110px\)\)/, "old thin-strip tray rule removed");
});

test("fort125: main.js size() tracks visualViewport dimensions and orientationchange", () => {
  const main = fs.readFileSync("pillars/mythos/fort/js/main.js", "utf8");
  assert.match(main, /function size\(\)\s*\{\s*const vv = window\.visualViewport/, "size() reads window.visualViewport");
  assert.match(main, /addEventListener\("orientationchange"/, "orientationchange triggers canvas resize");
});
test("browser full screen is opt-in and tracks the device exit button",async()=>{
 const source=await import('node:fs/promises');
 const base=new URL('../../pillars/mythos/fort/',import.meta.url);
 const [html,js]=await Promise.all(['index.html','js/main.js'].map(n=>source.readFile(new URL(n,base),'utf8')));
 assert.match(html,/button hidden[^>]+id="fullscreen"/);
 assert.match(js,/document\.fullscreenEnabled/);
 assert.match(js,/full\.onclick[\s\S]*root\.requestFullscreen\(\)/);
 assert.match(js,/fullscreenchange",syncFull/);
 assert.match(js,/await document\.exitFullscreen\(\)/);
});
