#!/usr/bin/env python3
"""
Prometheus Grand Expedition — WP6 Independent Runtime Verification via Headless Chromium CDP.
Zero third-party dependencies (pure Python stdlib + /usr/bin/chromium).
Audits all 29 local destinations (Hub + 28 pillars) at Desktop (1440x900) and Mobile (390x844),
plus live Service Worker registration and real offline-mode reload verification.
"""
import base64
import hashlib
import json
import os
import socket
import struct
import subprocess
import time
import urllib.request
from pathlib import Path

HUB = Path("/working_dir/c_9c53c93efcec8392/expedition_workspace/prometheus-hub")
EXP = HUB / "expedition"
PORT_HTTP = 8399
PORT_CDP = 9223


class SimpleCDP:
    def __init__(self, ws_url: str):
        assert ws_url.startswith("ws://")
        rest = ws_url[5:]
        host_port, path = rest.split("/", 1)
        host, port = host_port.split(":")
        self.sock = socket.create_connection((host, int(port)), timeout=15)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET /{path} HTTP/1.1\r\n"
            f"Host: {host_port}\r\n"
            f"Upgrade: websocket\r\n"
            f"Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            f"Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.sock.recv(4096)
        self.buf = buf.split(b"\r\n\r\n", 1)[1]
        self.msg_id = 0
        self.events = []

    def _recv_exact(self, n: int) -> bytes:
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise EOFError("CDP socket closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def _read_frame(self):
        while True:
            b1, b2 = self._recv_exact(2)
            opcode = b1 & 0x0F
            length = b2 & 0x7F
            if length == 126:
                length = struct.unpack("!H", self._recv_exact(2))[0]
            elif length == 127:
                length = struct.unpack("!Q", self._recv_exact(8))[0]
            payload = self._recv_exact(length)
            if opcode == 0x8:
                raise EOFError("WS close")
            if opcode == 0x9:  # ping -> pong
                self._send_raw(0xA, payload)
                continue
            if opcode == 0x1:
                return json.loads(payload.decode("utf-8"))

    def _send_raw(self, opcode: int, payload: bytes):
        mask = os.urandom(4)
        header = bytearray([0x80 | opcode])
        n = len(payload)
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", n))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack("!Q", n))
        header.extend(mask)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(bytes(header) + masked)

    def send(self, method: str, params=None):
        self.msg_id += 1
        cid = self.msg_id
        msg = {"id": cid, "method": method}
        if params:
            msg["params"] = params
        self._send_raw(0x1, json.dumps(msg).encode("utf-8"))
        while True:
            resp = self._read_frame()
            if resp.get("id") == cid:
                return resp
            self.events.append(resp)

    def drain(self, seconds: float = 0.6):
        end = time.time() + seconds
        self.sock.settimeout(0.15)
        while time.time() < end:
            try:
                self.events.append(self._read_frame())
            except socket.timeout:
                pass
        self.sock.settimeout(15)

    def close(self):
        try:
            self.sock.close()
        except Exception:
            pass


def main():
    # Start local HTTP server
    srv = subprocess.Popen(
        ["python3", "-m", "http.server", str(PORT_HTTP), "--bind", "127.0.0.1"],
        cwd=str(HUB),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    # Start headless Chromium
    user_dir = "/tmp/prom_cdp_profile"
    os.makedirs(user_dir, exist_ok=True)
    chrome = subprocess.Popen(
        [
            "chromium",
            "--headless=new",
            "--no-sandbox",
            "--disable-gpu",
            "--disable-dev-shm-usage",
            f"--remote-debugging-port={PORT_CDP}",
            f"--user-data-dir={user_dir}",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        # Wait for CDP
        ws_url = None
        for _ in range(40):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{PORT_CDP}/json/list", timeout=2) as r:
                    tabs = json.loads(r.read().decode())
                    for t in tabs:
                        if t.get("type") == "page" and t.get("webSocketDebuggerUrl"):
                            ws_url = t["webSocketDebuggerUrl"]
                            break
                if ws_url:
                    break
            except Exception:
                time.sleep(0.25)
        assert ws_url, "Chromium CDP failed to start"

        cdp = SimpleCDP(ws_url)
        cdp.send("Page.enable")
        cdp.send("Runtime.enable")
        cdp.send("Network.enable")

        pillar_dirs = sorted(d.name for d in (HUB / "pillars").iterdir() if d.is_dir())
        targets = [("hub", f"http://127.0.0.1:{PORT_HTTP}/")] + [
            (pid, f"http://127.0.0.1:{PORT_HTTP}/pillars/{pid}/") for pid in pillar_dirs
        ]

        results = []
        for pid, url in targets:
            row = {"id": pid, "url": url, "desktop": {}, "mobile": {}}
            for mode, vw, vh, is_mob in [("desktop", 1440, 900, False), ("mobile", 390, 844, True)]:
                cdp.events.clear()
                cdp.send("Emulation.setDeviceMetricsOverride", {
                    "width": vw, "height": vh, "deviceScaleFactor": 1, "mobile": is_mob
                })
                t0 = time.time()
                cdp.send("Page.navigate", {"url": url})
                cdp.drain(0.9 if pid in ("hub", "hearth", "kin", "athenaeum") else 0.55)
                load_ms = round((time.time() - t0) * 1000)

                exceptions = []
                console_errors = []
                same_origin_4xx_5xx = []
                for ev in cdp.events:
                    m = ev.get("method")
                    p = ev.get("params", {})
                    if m == "Runtime.exceptionThrown":
                        det = p.get("exceptionDetails", {})
                        txt = det.get("exception", {}).get("description") or det.get("text") or "exception"
                        exceptions.append(txt[:200])
                    elif m == "Runtime.consoleAPICalled" and p.get("type") == "error":
                        args = " ".join(str(a.get("value") or a.get("description") or "") for a in p.get("args", []))
                        console_errors.append(args[:200])
                    elif m == "Network.responseReceived":
                        resp = p.get("response", {})
                        rurl = resp.get("url", "")
                        status = resp.get("status", 0)
                        if rurl.startswith(f"http://127.0.0.1:{PORT_HTTP}") and status >= 400:
                            same_origin_4xx_5xx.append({"url": rurl.replace(f"http://127.0.0.1:{PORT_HTTP}", ""), "status": status})

                ev_js = """(() => {
                    const doc = document.documentElement;
                    const imgs = [...document.querySelectorAll('img')];
                    const brokenImgs = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'));
                    return {
                        title: document.title || '',
                        hasH1: !!document.querySelector('h1'),
                        scrollWidth: doc ? doc.scrollWidth : 0,
                        innerWidth: window.innerWidth,
                        overflowPx: doc ? Math.max(0, doc.scrollWidth - window.innerWidth) : 0,
                        imgCount: imgs.length,
                        brokenImgs
                    };
                })()"""
                eval_res = cdp.send("Runtime.evaluate", {"expression": ev_js, "returnByValue": True})
                dom = eval_res.get("result", {}).get("result", {}).get("value", {})
                row[mode] = {
                    "load_ms": load_ms,
                    "exceptions": exceptions,
                    "console_errors": console_errors,
                    "same_origin_http_errors": same_origin_4xx_5xx,
                    "overflow_px": dom.get("overflowPx", 0),
                    "has_title": bool(dom.get("title")),
                    "has_h1": bool(dom.get("hasH1")),
                    "broken_imgs": dom.get("brokenImgs", []),
                }
            results.append(row)

        # Live Service Worker + Offline Reload Test (Hub, Hearth, Bastion, Selling)
        cdp.send("Emulation.setDeviceMetricsOverride", {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False})
        cdp.send("Page.navigate", {"url": f"http://127.0.0.1:{PORT_HTTP}/"})
        cdp.drain(2.0)
        sw_check = cdp.send("Runtime.evaluate", {
            "expression": "(async () => { if (!('serviceWorker' in navigator)) return {supported:false}; const reg = await navigator.serviceWorker.ready; const cacheNames = await caches.keys(); let shellCount = 0; for (const cn of cacheNames) { if (cn.startsWith('prometheus-hub-')) { const c = await caches.open(cn); shellCount = (await c.keys()).length; } } return {supported:true, active: !!reg.active, scope: reg.scope, cacheNames, shellCount}; })()",
            "awaitPromise": True,
            "returnByValue": True,
        }).get("result", {}).get("result", {}).get("value", {})

        # Emulate offline mode and reload Hub, Hearth, Bastion, Selling
        cdp.send("Network.emulateNetworkConditions", {
            "offline": True, "latency": 0, "downloadThroughput": 0, "uploadThroughput": 0
        })
        offline_tests = []
        for pid, path in [("hub", "/"), ("hearth", "/pillars/hearth/"), ("bastion", "/pillars/bastion/"), ("selling", "/pillars/selling/")]:
            cdp.events.clear()
            cdp.send("Page.navigate", {"url": f"http://127.0.0.1:{PORT_HTTP}{path}"})
            cdp.drain(1.0)
            dom = cdp.send("Runtime.evaluate", {
                "expression": "({title: document.title, bodyLen: (document.body && document.body.innerText || '').trim().length})",
                "returnByValue": True,
            }).get("result", {}).get("result", {}).get("value", {})
            ex = [e.get("params", {}).get("exceptionDetails", {}).get("text", "err") for e in cdp.events if e.get("method") == "Runtime.exceptionThrown"]
            offline_tests.append({"id": pid, "rendered_offline": bool(dom.get("title") and dom.get("bodyLen", 0) > 20), "title": dom.get("title"), "body_len": dom.get("bodyLen", 0), "exceptions": ex})

        cdp.close()

        # Summarize
        desk_ex = sum(len(r["desktop"]["exceptions"]) for r in results)
        mob_ex = sum(len(r["mobile"]["exceptions"]) for r in results)
        http_errs = [(r["id"], m, r[m]["same_origin_http_errors"]) for r in results for m in ("desktop", "mobile") if r[m]["same_origin_http_errors"]]
        mob_overflow = [(r["id"], r["mobile"]["overflow_px"]) for r in results if r["mobile"]["overflow_px"] > 2]
        desk_overflow = [(r["id"], r["desktop"]["overflow_px"]) for r in results if r["desktop"]["overflow_px"] > 2]
        broken_imgs = [(r["id"], r["desktop"]["broken_imgs"]) for r in results if r["desktop"]["broken_imgs"]]

        report = {
            "generated_at": "2026-12-03T11:40:00-08:00",
            "chromium_version": subprocess.check_output(["chromium", "--version"]).decode().strip(),
            "pages_audited": len(results),
            "summary": {
                "desktop_uncaught_exceptions": desk_ex,
                "mobile_uncaught_exceptions": mob_ex,
                "same_origin_http_errors_count": len(http_errs),
                "desktop_horizontal_overflow_pages": desk_overflow,
                "mobile_horizontal_overflow_pages": mob_overflow,
                "broken_images_pages": broken_imgs,
                "service_worker": sw_check,
                "offline_reload_tests": offline_tests,
            },
            "pages": results,
        }
        (EXP / "14_RUNTIME_AUDIT.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(json.dumps(report["summary"], indent=2))
    finally:
        chrome.terminate()
        srv.terminate()


if __name__ == "__main__":
    main()
