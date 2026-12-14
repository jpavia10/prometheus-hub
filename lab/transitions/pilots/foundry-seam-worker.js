/* Foundry molten seam, rendered off the main thread (Grok, 14 Dec 2026).
   The page hands this worker an OffscreenCanvas; WebGL context creation and shader compile/link happen here, so neither can
   block a frame, a tap or a Skip on the main thread (on the hub's integration page, getContext("webgl") alone measured
   200-670 ms on the main thread, emulated). Messages in: {init, canvas, frag} then {W, H, t, a, y} per frame; out: "ready" or "fail".
   Reads nothing, fetches nothing. */
let gl = null, U = null, cv = null;
function init(canvas, frag) {
  cv = canvas; gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return false;
  const ext = gl.getExtension("KHR_parallel_shader_compile");
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const vs = sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}"), fs = sh(gl.FRAGMENT_SHADER, frag);
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  const finish = () => {
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { postMessage("fail"); return; }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (k) => gl.getUniformLocation(pr, k); U = { R: u("R"), T: u("T"), A: u("A"), Y: u("Y") };
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); postMessage("ready");
  };
  if (ext) { const poll = () => (gl.getProgramParameter(pr, ext.COMPLETION_STATUS_KHR) ? finish() : setTimeout(poll, 8)); poll(); } else finish();
  return true;
}
onmessage = (e) => {
  const m = e.data || {};
  if (m.init) { try { if (!init(m.canvas, m.frag)) postMessage("fail"); } catch { postMessage("fail"); } return; }
  if (!U) return;
  const s = 0.5, w = Math.max(1, m.W * s | 0), h = Math.max(1, m.H * s | 0);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h); gl.uniform2f(U.R, w, h); gl.uniform1f(U.T, m.t); gl.uniform1f(U.A, m.a); gl.uniform1f(U.Y, m.y); gl.drawArrays(gl.TRIANGLES, 0, 3);
};
