# Fort on a cold offline launch

The [test](../../../tools/fort/offline-boot.cjs) starts a clean Chromium context on a random loopback port. It installs the real service worker with the standalone Fort scope from a CSS page, before opening the game. It closes that tab, terminates the local server, verifies a new request fails and sets the browser offline. A new tab then opens the game for the first time using the test entry. The game runs its actual Make camp action and the test advances simulation time. This checks the standalone worker and the game. It does not exercise sharing, authentication, installation on Android or the cinematic.

| Main at 707888b | Repaired worker | Camp after the click |
|---|---|---|
| ![Import stalls](offline-before-phone.jpg) | ![Ready to camp](offline-ready-phone.jpg) | ![Nine settlers](offline-ready-camp.jpg) |

[Main](offline-before.json) cached 325 entries. The missing garrison-counts.js dependency stopped boot. With the script included, boot worked and the optional first roster request still failed. The [final run](offline-ready.json) cached 327 entries, had no missing JS or JSON requests during the run and reached camp_complete with nine people and navigator.onLine false. Only the initial roster data is included, as a best-effort entry. The other batches and portrait library are still loaded on demand.

For reproduction, use Playwright with Chromium, Python 3 and Node. From the checkout root run `node tools/fort/offline-boot.cjs offline-ready .`. Pass a clean fort240 checkout as the last argument and use tag `offline-before` to see the failing control. Set CHROMIUM_PATH and FORT_EVIDENCE to select a local Chromium executable and evidence directory.
