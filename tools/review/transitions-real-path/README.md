# Journeys on the real tap path (19 Dec 2026), EMULATED evidence

Headless Chrome (SwiftShader) at 384x832 with touch, against a local static server of branch `claude/transitions-real-path`
(media paths passed through to the live media site). **Not a phone.** Each sheet samples a CDP screencast every 120 ms.

Path tapped, as on the phone: city -> district (`go/theatre`, `go/acropolis`) -> destination pin (`see/<id>`) -> its door
(`entry`, "Stage door") -> **Step inside** (`city-atlas/interiors/?room=<id>`) -> the room's way out (`#exit`) back to the city.

| sheet | what it shows | measured (adapter's own log) |
|---|---|---|
| `cinema-in.jpg` | Step inside -> curtain-stage arrival -> the Cinema room | arrival, expressive, 1.10 s, first frame 47-52 ms after the room's scripts ran |
| `cinema-out.jpg` | Entrance -> return journey -> the city at the Cinema's door | return, expressive, 0.66 s |
| `athenaeum-in.jpg` / `athenaeum-out.jpg` | the same for the Athenaeum (portico-constellation) | arrival 1.41 s, return 0.66 s |
| `cinema-reduced-motion-*.jpg` | prefers-reduced-motion | arrival: still poster crossfade 0.41 s; return: plain fade 0.22 s |

Reproduce: serve the branch on 127.0.0.1:8931, then `python3 capture.py dionysia theatre [reduced]` and
`python3 sheet.py shots-dionysia/run.json cinema <out dir>`.
