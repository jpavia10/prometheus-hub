/* Prometheus deck: offline shell. Same-origin only; the weather is never cached here (the deck keeps its own last reading).
   Pages and code: network first, cache as the fallback, so a new build shows up on the next load and the deck still opens offline.
   Pictures, fonts, sounds and models (2026-11-25, c9, the phone pass): from their own cache at once, refreshed behind for next time.
   That cache outlives builds (its name does not start "prometheus-hub-"), so a new build no longer re-downloads every painting, and on a
   phone a page no longer waits on the network for its font and its painting (the late font was reflowing the text). */
var CACHE = "prometheus-hub-deck-d194-atlas3-camera1-parallax1-worlds1-finder1-market1-r5fix1-boot-resource1-sharedworld1-swguard1-r9finder1-aether1-return-clock1-living5-v42a-table33-motion1-workspaces1-sky1-vaultstock1-full8k1-journeys1-kinload1-archive1-calliope1-desk1-iris1-academia1-archimedes1-elysium1-dionysia1-orpheus1-aesthetica1-daedalus1-ambrosia1-demeter1-artemis1-chronicle1-roomback1-savedata1-tasks1-privacyhonesty1-splash2-lag1-lights2-ptx1-athenaeum2-sky1-ptxroom1-astra4live1-astra4public2-sharpdoor1-film2-roomlights1-tiles1-roomentry1-flightguard1-fort181-places9-highwater3-arguscatalog1-argustitan1-entrance1-fort232-hubload1-astrasplash1-fort233-fort234-fort235-fort236-fort237-fort238-fort239-fort240-fort241-load1-fort242-fort243-fort244-fort245";
var MEDIA = "prometheus-media-v1", MEDIA_RE = /\.(webp|png|jpe?g|gif|svg|woff2?|webm|m4a|mp3|glb)$/i;
/* D5 precache safety. CRITICAL is the smallest shell that can boot the city
   and the classic deck offline; every entry is also in SHELL below and the
   precache audit proves each exists on disk. Install is gated on CRITICAL:
   if any of it cannot be cached, install fails and the previous service
   worker keeps serving its complete shell instead of this build stranding
   the installed PWA on a partial precache. The remaining SHELL entries
   stay best-effort. MEDIA_MAX bounds the media cache by entry count
   (oldest first); it was previously unbounded. */
var CRITICAL = [
  "./", "./index.html", "./legacy.html", "./manifest.webmanifest", "./pillars.json",
  "./city-atlas/route.js", "./city-atlas/camera.js", "./city-atlas/viewer.js",
  "./city-atlas/finder.js", "./city-atlas/atlas.json", "./city-atlas/seals.json",
  "./deck/access.js", "./deck/entrance.js", "./deck/entrance.css", "./deck/lock.js"
];
var MEDIA_MAX = 160;
function trimMedia(media) {
  return media.keys().then(function (keys) {
    var excess = keys.length - MEDIA_MAX;
    if (excess <= 0) return;
    return Promise.all(keys.slice(0, excess).map(function (key) { return media.delete(key); }));
  }).catch(function () {});
}
var PILLAR_IDS = [
  "kairos", "hearth", "garage", "apollo", "selling", "records", "icarus", "hermes",
  "piano", "bastion", "athenaeum", "odyssey", "privacy", "argus", "games", "forge", "foundry",
  "observatory", "kin", "sylade", "aether", "polis", "mythos", "continuity", "atlas", "aegis", "quartermaster"
];
var SHELL = [
  "./pillars/forge/room.js",
  "./pillars/hermes/reply-desk.js",
  "./pillars/hermes/room.js",
  "./pillars/hermes/reply-desk.css",
  "./pillars/argus/gallery/",
  "./pillars/argus/gallery/index.html",
  "./pillars/argus/gallery-core.mjs",
  "./pillars/argus/gallery.mjs",
  "./pillars/argus/catalog/",
  "./pillars/argus/catalog/index.html",
  "./pillars/argus/catalog-core.mjs",
  "./pillars/argus/catalog.mjs",
  "./pillars/argus/room.js",
  "./pillars/argus/photo-policy.js",
  "./pillars/apollo/meal-journal.js",
  "./pillars/kin/workspaces.css",
  "./pillars/kin/workspaces.js",
  "./lab/integration/host.mjs", "./kit/mythos-room.mjs", "./lab/integration/city-host.mjs",
  "./lab/integration/city-scene.mjs", "./lab/integration/presentation.mjs",
  "./city-atlas/interiors/registry.mjs", "./city-atlas/interiors/lights.mjs", "./city-atlas/interiors/media.mjs",
  "./city-atlas/interiors/", "./city-atlas/interiors/index.html", "./city-atlas/interiors/room.css",
  "./city-atlas/interiors/room.mjs", "./city-atlas/interiors/navigation.mjs",
  "./lab/transitions/astra/watch/", "./lab/transitions/astra/watch/index.html", "./lab/transitions/astra/watch/watch.mjs",
  "./lab/transitions/astra/routes.js", "./lab/transitions/astra/bridge.js", "./lab/transitions/astra/flight.mjs", "./lab/transitions/astra/optics.mjs", "./lab/transitions/astra/air.mjs", "./lab/transitions/astra/threshold.mjs",
  "./lab/transitions/adapter/boot.mjs",
  "./lab/transitions/adapter/interior-lifecycle.mjs",
  /* the journeys are on by default (19 Dec 2026): their small code core, so a cold offline open still plays the procedural journey */
  "./lab/transitions/adapter/adapter.mjs", "./lab/transitions/adapter/runtime.mjs",
  "./lab/transitions/player.mjs", "./lab/transitions/plan.mjs",
  "./lab/transitions/pilots/kit.mjs", "./lab/transitions/pilots/generic.mjs",
  "./lab/transitions/pilots/district.mjs", "./lab/transitions/pilots/scenes.mjs",

  "./deck/core/boot-resources.js",
  "./pillars/aether/world-status.mjs",
  /* Offline closure for living city; verified by shared-experience-offline.test.mjs. */
  "./kit/world-director.mjs",
  "./kit/audio-focus.mjs",
  "./kit/prometheus-runtime.mjs",
  "./kit/atmosphere-capabilities.mjs",
  "./kit/world-transition-bridge.mjs",
  "./kit/city-signals.mjs",
  "./city-atlas/atmosphere/ambience.mjs",
  "./city-atlas/atmosphere/pilot-masks.mjs",
  "./city-atlas/atmosphere/catalog.mjs",
  "./city-atlas/atmosphere/grades.mjs",
  "./city-atlas/atmosphere/compositor.mjs",
  "./pillars/mythos/scene.js", "./pillars/mythos/room.js", "./pillars/mythos/desk.webp", "./pillars/mythos/shelf.webp",
  "./pillars/privacy/panes.js", "./pillars/privacy/room.js", "./pillars/privacy/scene.js", "./pillars/privacy/shelf.webp",
  "./pillars/continuity/room.js", "./pillars/continuity/shelf.webp", "./pillars/continuity/unlit.webp", "./pillars/continuity/scene.js", "./pillars/continuity/vault-storage.js",
  "./city-atlas/atmosphere/site-motion.mjs", "./city-atlas/atmosphere/exterior-lights.mjs",
  "./city-atlas/atmosphere/sky-clock.mjs",
  "./city-atlas/atmosphere/aether-bridge.mjs",
  "./city-atlas/atmosphere/scene-masks-51.mjs",
  "./city-atlas/atmosphere/personalities.mjs",
  "./city-atlas/atmosphere/interactions.mjs",
  "./city-atlas/atmosphere/continuity.mjs",
  "./pillars/aether/world-adapter.mjs",
  "./city-atlas/restoration.mjs", "./kit/media/manifest.json", "./kit/media/media.mjs", "./city-atlas/lantern/light.mjs", "./city-atlas/lantern/masks.mjs", "./city-atlas/lantern/preview.mjs",
  "./kit/placeholder.css", "./pillars/dionysia/", "./pillars/dionysia/index.html", "./pillars/dionysia/pillar.json", "./pillars/dionysia/app.css", "./pillars/dionysia/app.js", "./pillars/dionysia/program.js", "./pillars/dionysia/stage.js", "./art/worlds/world_dionysia.webp", "./art/worlds/world_dionysia_depth.webp", "./art/worlds/world_dionysia_lights.webp", "./pillars/orpheus/", "./pillars/orpheus/index.html", "./pillars/orpheus/pillar.json", "./pillars/orpheus/app.css", "./pillars/orpheus/app.js", "./pillars/orpheus/queue.js", "./pillars/orpheus/stage.js", "./art/worlds/world_orpheus.webp", "./art/worlds/world_orpheus_depth.webp", "./art/worlds/world_orpheus_lights.webp", "./pillars/daedalus/", "./pillars/daedalus/index.html", "./pillars/daedalus/pillar.json", "./pillars/daedalus/app.css", "./pillars/daedalus/app.js", "./pillars/daedalus/devices.js", "./pillars/daedalus/stage.js", "./art/worlds/world_daedalus.webp", "./art/worlds/world_daedalus_depth.webp", "./art/worlds/world_daedalus_lights.webp", "./pillars/chronicle/", "./pillars/chronicle/index.html", "./pillars/chronicle/pillar.json", "./pillars/chronicle/app.css", "./pillars/chronicle/app.js", "./pillars/chronicle/memories.js", "./pillars/chronicle/stage.js", "./art/worlds/world_chronicle.webp", "./art/worlds/world_chronicle_depth.webp", "./art/worlds/world_chronicle_lights.webp", "./pillars/demeter/", "./pillars/demeter/index.html", "./pillars/demeter/pillar.json", "./pillars/demeter/app.css", "./pillars/demeter/app.js", "./pillars/demeter/garden.js", "./pillars/demeter/stage.js", "./art/worlds/world_demeter.webp", "./art/worlds/world_demeter_depth.webp", "./art/worlds/world_demeter_lights.webp", "./pillars/ambrosia/", "./pillars/ambrosia/index.html", "./pillars/ambrosia/pillar.json", "./pillars/ambrosia/app.css", "./pillars/ambrosia/app.js", "./pillars/ambrosia/recipes.js", "./pillars/ambrosia/stage.js", "./art/worlds/world_ambrosia.webp", "./art/worlds/world_ambrosia_depth.webp", "./art/worlds/world_ambrosia_lights.webp", "./pillars/academia/", "./pillars/academia/index.html", "./pillars/academia/pillar.json", "./pillars/academia/app.css", "./pillars/academia/app.js", "./pillars/academia/practice.js", "./pillars/academia/stage.js", "./art/worlds/world_academia.webp", "./art/worlds/world_academia_depth.webp", "./art/worlds/world_academia_lights.webp", "./pillars/artemis/", "./pillars/artemis/index.html", "./pillars/artemis/pillar.json", "./pillars/artemis/app.css", "./pillars/artemis/app.js", "./pillars/artemis/companions.js", "./pillars/artemis/stage.js", "./art/worlds/world_artemis.webp", "./art/worlds/world_artemis_depth.webp", "./art/worlds/world_artemis_lights.webp", "./pillars/archimedes/", "./pillars/archimedes/index.html", "./pillars/archimedes/pillar.json", "./pillars/archimedes/app.css", "./pillars/archimedes/app.js", "./pillars/archimedes/models.js", "./pillars/archimedes/stage.js", "./art/worlds/world_archimedes.webp", "./art/worlds/world_archimedes_depth.webp", "./art/worlds/world_archimedes_lights.webp", "./pillars/aesthetica/", "./pillars/aesthetica/index.html", "./pillars/aesthetica/pillar.json", "./pillars/aesthetica/app.css", "./pillars/aesthetica/app.js", "./pillars/aesthetica/exhibit.js", "./pillars/aesthetica/stage.js", "./art/worlds/world_aesthetica.webp", "./art/worlds/world_aesthetica_depth.webp", "./art/worlds/world_aesthetica_lights.webp", "./pillars/elysium/", "./pillars/elysium/index.html", "./pillars/elysium/pillar.json", "./pillars/elysium/app.css", "./pillars/elysium/app.js", "./pillars/elysium/retreat.js", "./pillars/elysium/stage.js", "./pillars/elysium/view.js", "./art/worlds/world_elysium.webp", "./art/worlds/world_elysium_depth.webp", "./art/worlds/world_elysium_lights.webp", "./pillars/calliope/", "./pillars/calliope/index.html", "./pillars/calliope/pillar.json", "./pillars/calliope/app.js", "./pillars/calliope/app.css", "./pillars/calliope/reader.js", "./pillars/calliope/stage.js", "./art/worlds/world_calliope.webp", "./art/worlds/world_calliope_depth.webp", "./art/worlds/world_calliope_lights.webp", "./pillars/iris/", "./pillars/iris/index.html", "./pillars/iris/pillar.json", "./pillars/iris/app.css", "./pillars/iris/app.js", "./pillars/iris/bench.js", "./pillars/iris/stage.js", "./art/worlds/world_iris.webp", "./art/worlds/world_iris_depth.webp", "./art/worlds/world_iris_lights.webp",
  "./city-atlas/first-fire/scene.js", "./city-atlas/first-fire/arrival.js", "./city-atlas/first-fire/arrival.css",
  "./city-atlas/first-fire/opal.webp", "./city-atlas/first-fire/score.js",
  "./city-atlas/first-fire/origin.webp", "./city-atlas/first-fire/titan.webp", "./city-atlas/first-fire/world.webp", "./city-atlas/first-fire/arcade.webp", "./city-atlas/scenes/harbor.jpg",
  "./city-atlas/first-fire/bronze.webp", "./city-atlas/first-fire/glints.webp", "./city-atlas/first-fire/gate.webp", "./city-atlas/first-fire/title.webp",
  "./", "./index.html", "./legacy.html", "./city-atlas/route.js", "./city-atlas/camera.js", "./city-atlas/viewer.js", "./city-atlas/fort-way.webp", "./city-atlas/deep-link.mjs", "./city-atlas/finder.js", "./city-atlas/atlas.json", "./city-atlas/seals.json", "./city-atlas/scenes/city.jpg", "./manifest.webmanifest", "./pillars.json",
  "./pillars/kairos/methods.js", "./pillars/kairos/fixed-dates.js", "./deck/core/deadlines.js",
  "./deck/deck.css", "./deck/access.js", "./deck/entrance.js", "./deck/entrance.css", "./deck/lock.js", "./deck/app.js", "./deck/caps.js", "./deck/pillars.js",
  "./deck/core/legacy.js", "./deck/core/fx.js", "./deck/core/voice.js", "./deck/core/reach.js", "./deck/core/graph.js", "./kit/record-graph.mjs", "./deck/core/intel.js", "./deck/core/town-plates.js", "./deck/data/titan-bridge.json",
  "./deck/core/store.js", "./deck/core/dates.js", "./deck/core/ui.js", "./deck/core/feeds.js", "./deck/core/atmo.js", "./deck/core/weather.js", "./deck/core/ics.js", "./deck/core/now.js", "./deck/core/session.js",
  "./deck/models/time.js", "./deck/models/money.js", "./deck/models/profile.js",
  "./deck/views/picture.js", "./deck/views/realm.js", "./deck/views/townsound.js", "./deck/core/season.js", "./deck/views/wxchip.js", "./deck/views/menu.js", "./art/worlds/index.json", "./art/worlds/world_home.webp", "./art/worlds/strip.webp", "./art/worlds/strip.json", "./deck/views/parts.js", "./deck/views/orrery.js", "./deck/splash.js", "./deck/splash-shader.js", "./deck/views/time.js", "./deck/views/money.js", "./deck/views/system.js",
  "./deck/data/focus.js", "./deck/data/demo.js", "./deck/data/money-words.js", "./deck/data/fixed-dates.json", "./deck/data/issuers.json", "./deck/data/offers.json", "./deck/data/payoff-cases.json",
  "./deck/fonts/outfit-latin-wght-normal.woff2",
  "./kit/prometheus.css", "./kit/kit.js", "./kit/audio.js", "./kit/homestead-cockpit.js", "./kit/studio-cockpit.js", "./kit/sovereign-cockpit.js", "./kit/journey-craft-cockpit.js", "./kit/civic-wealth-v2.js", "./kit/creative-mind-v2.js", "./kit/world.js", "./kit/bus.js", "./kit/records.js", "./kit/links.js", "./kit/cockpit-core.js", "./kit/search-index.js", "./kit/bridge.js", "./kit/stage.js", "./kit/refs.js",
  "./kit/fonts/outfit-latin-300-normal.woff2", "./kit/fonts/outfit-latin-400-normal.woff2", "./kit/fonts/outfit-latin-500-normal.woff2",
  "./icons/favicon-32.png", "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"
].concat(PILLAR_IDS.reduce(function (acc, id) {
  acc.push("./pillars/" + id + "/", "./pillars/" + id + "/index.html", "./pillars/" + id + "/pillar.json", "./pillars/" + id + "/app.css");
  if (id !== "athenaeum") acc.push("./pillars/" + id + "/app.js", "./pillars/" + id + "/stage.js");
  return acc;
}, [])).concat([
  "./pillars/aegis/research-r11.js", "./pillars/aether/research-r11.js", "./pillars/apollo/research-r11.js", "./pillars/argus/research-r11.js", "./pillars/atlas/research-r11.js", "./pillars/bastion/research-r11.js", "./pillars/continuity/research-r11.js", "./pillars/foundry/research-r11.js", "./pillars/games/research-r11.js", "./pillars/garage/research-r11.js", "./pillars/hearth/research-r11.js", "./pillars/hermes/research-r11.js", "./pillars/icarus/research-r11.js", "./pillars/kairos/research-r11.js", "./pillars/kin/research-r11.js", "./pillars/mythos/research-r11.js", "./pillars/observatory/research-r11.js", "./pillars/odyssey/research-r11.js", "./pillars/piano/research-r11.js", "./pillars/polis/research-r11.js", "./pillars/privacy/research-r11.js", "./pillars/quartermaster/research-r11.js", "./pillars/records/research-r11.js", "./pillars/selling/research-r11.js", "./pillars/hearth/research-r10.js", "./pillars/records/research-r10.js", "./pillars/selling/research-r10.js", "./pillars/garage/research-r10.js", "./pillars/bastion/research-r10.js", "./pillars/kairos/research-r10.js", "./pillars/aegis/research-r9.js", "./pillars/aether/research-r9.js", "./pillars/atlas/research-r9.js", "./pillars/garage/research-r9.js", "./pillars/hearth/research-r9.js", "./pillars/icarus/research-r9.js", "./pillars/odyssey/research-r9.js", "./pillars/piano/research-r9.js", "./pillars/polis/research-r9.js", "./pillars/selling/research-r9.js", "./pillars/kin/research-r9.js",
  "./pillars/kin/lineage/album-blog.js", "./pillars/atlas/pay.js", "./pillars/aegis/cover.js", "./pillars/quartermaster/calc.js", "./pillars/quartermaster/request-inbox.js", "./pillars/quartermaster/stock-writer.mjs", "./pillars/quartermaster/receipt-contract.mjs", "./pillars/quartermaster/stock-register.mjs", "./pillars/garage/lights-ref.js", "./pillars/hearth/deck-ref.js", "./pillars/bastion/evac-ref.js", "./pillars/bastion/routes.js", "./pillars/privacy/s24-ref.js", "./pillars/athenaeum/vault.js", "./pillars/athenaeum/ideas-seed.js", "./pillars/athenaeum/history-seed.js",
  "./pillars/odyssey/odyssey-data.js", "./pillars/odyssey/room.js", "./pillars/odyssey/basemap.js", "./pillars/odyssey/photos.js", "./pillars/odyssey/us-photo-places.js", "./pillars/odyssey/odyssey-extra.js", "./pillars/odyssey/globe.js", "./pillars/polis/kern-rules.js", "./pillars/continuity/legacy-policies.js", "./pillars/hearth/permits.js", "./pillars/hearth/house3d.js", "./pillars/hearth/js/three-global.js", "./pillars/hearth/js/config.js", "./pillars/hearth/js/materials.js", "./pillars/hearth/js/geometry-exterior.js", "./pillars/hearth/js/geometry-interior.js", "./pillars/hearth/js/overlays.js", "./pillars/hearth/js/camera.js", "./pillars/hearth/js/viewer3d.js", "./pillars/hearth/data/house-config.json", "./pillars/argus/corpus-data.js", "./pillars/observatory/subjects-seed.js",
  "./pillars/quartermaster/room.js", 
  "./pillars/atlas/room.js", 
  "./pillars/aegis/room.js", 
  
  "./pillars/athenaeum/question-desk.css", "./pillars/athenaeum/js/question-desk.mjs", "./pillars/athenaeum/js/editor.mjs", "./pillars/athenaeum/lab/astra/paths.mjs", "./pillars/athenaeum/lab/astra/weave.mjs",
  "./pillars/athenaeum/js/app.js", "./pillars/athenaeum/js/room.mjs", "./pillars/athenaeum/js/painted-sky.mjs", "./pillars/athenaeum/room.css", "./pillars/athenaeum/js/sky.js", "./pillars/athenaeum/js/model.js", "./pillars/athenaeum/js/library.js", "./pillars/athenaeum/js/knowledge-api.mjs", "./pillars/athenaeum/js/knowledge.mjs", "./pillars/athenaeum/js/knowledge-inquiries.mjs", "./pillars/athenaeum/data/inquiries-v1.mjs", "./pillars/athenaeum/data/inquiries-v2.mjs", "./pillars/athenaeum/data/inquiries-v3.mjs", "./kit/knowledge-context.mjs", "./pillars/athenaeum/data/ideas-curated.js", "./pillars/athenaeum/data/ideas-realworld.js", "./pillars/athenaeum/data/cause-event-consequence.json", "./pillars/athenaeum/js/threads.mjs", "./pillars/athenaeum/data/threads.json",
  "./pillars/kin/lineage/data.js", "./pillars/kin/lineage/album.js", "./pillars/kin/lineage/stories.js", "./pillars/kin/lineage/kinship.js", "./pillars/kin/lineage/lineage.js", "./pillars/kin/kin-observatory.js",
  "./pillars/kin/album/", "./pillars/kin/album/index.html", "./pillars/kin/album/album.css", "./pillars/kin/album/app.js", "./pillars/kin/album/catalog.js", "./kit/history.js", "./pillars/athenaeum/data/world-history.js", "./pillars/kin/lineage/lineage.css", "./kit/vendor/three/build/three.module.min.js",
  "./pillars/kin/tree/", "./pillars/kin/tree/index.html", "./pillars/kin/tree/tree.css", "./pillars/kin/tree/main.js", "./pillars/kin/tree/core.js", "./pillars/kin/tree/gfx.js", "./pillars/kin/tree/globe.js", "./pillars/kin/tree/poster.webp",
  "./pillars/kin/tree/fonts/cormorant-garamond-latin-500-normal.woff2", "./pillars/kin/tree/fonts/cormorant-garamond-latin-600-normal.woff2", "./pillars/kin/tree/fonts/cormorant-garamond-latin-500-italic.woff2"
]).concat([
  /* Auto-synced by tools/audit/sw-precache-audit.mjs (Expedition WP1) */
  "./kit/ref.js",
  "./pillars/aether/climate-data.js",
  "./pillars/aether/climate.js",
  "./pillars/aether/light.js",
  "./pillars/aether/research-r6.js",
  "./pillars/aether/research-r7.js",
  "./pillars/aether/stations-data.js",
  "./pillars/aether/sun.js",
  "./pillars/aether/room.js",
  "./pillars/apollo/exercises.js",
  "./pillars/apollo/foods.js",
  "./pillars/apollo/lookup.js",
  "./pillars/apollo/room.js",
  "./pillars/apollo/manifest.webmanifest",
  "./pillars/apollo/research-r6.js",
  "./pillars/apollo/research-r7.js",
  "./pillars/argus/exif.js",
  "./pillars/argus/manifest.webmanifest",
  "./pillars/argus/research-r6.js",
  "./pillars/argus/research-r7.js",
  "./pillars/argus/tags.js",
  "./pillars/bastion/alerts.js",
  "./pillars/bastion/room.js",
  "./pillars/bastion/calc.js",
  "./pillars/bastion/research-r6.js",
  "./pillars/bastion/research-r7.js",
  "./pillars/continuity/binder-seed.js",
  "./pillars/continuity/research-r6.js",
  "./pillars/continuity/research-r7.js",
  "./pillars/continuity/small-estate.js",
  "./pillars/foundry/blueprints.js",
  "./pillars/foundry/room.js",
  "./pillars/foundry/build-states.js",
  "./pillars/foundry/research-r6.js",
  "./pillars/foundry/research-r7.js",
  "./pillars/games/title-notes.js",
  "./pillars/games/title-detail.js",
  "./pillars/games/title-detail.css",
  "./pillars/games/games-data.js",
  "./pillars/games/gta6-facts.js",
  "./pillars/games/gta6.js",
  "./pillars/games/room.js",
  "./pillars/games/research-r6.js",
  "./pillars/games/research-r7.js",
  "./pillars/garage/calc.js",
  "./pillars/garage/room.js",
  "./pillars/garage/fees.js",
  "./pillars/garage/mt07.js",
  "./pillars/garage/recalls.js",
  "./pillars/garage/reference-data.js",
  "./pillars/garage/reference.js",
  "./pillars/garage/research-r7.js",
  "./pillars/garage/schedule.js",
  "./pillars/garage/showroom.js",
  "./pillars/hearth/data/reference.js",
  "./pillars/hearth/deck-panels.js",
  "./pillars/hearth/deck-research.js",
  "./pillars/hearth/research-r6.js",
  "./pillars/hearth/research-r7.js",
  "./pillars/hearth/snow-rule.js",
  "./pillars/hearth/room.js",
  "./pillars/hearth/progress.js",
  "./pillars/hearth/specs.js",
  "./pillars/hermes/billers.js",
  "./pillars/hermes/builder.js",
  "./pillars/hermes/lanes.js",
  "./pillars/hermes/lures-panel.js",
  "./pillars/hermes/manifest.webmanifest",
  "./pillars/hermes/operators.js",
  "./pillars/hermes/phishing-lures.js",
  "./pillars/hermes/research-r6.js",
  "./pillars/icarus/analytics.js",
  "./pillars/icarus/room.js",
  "./pillars/icarus/eval.js",
  "./pillars/icarus/manifest.webmanifest",
  "./pillars/icarus/market-days.js",
  "./pillars/icarus/market.js",
  "./pillars/icarus/metrics.js",
  "./pillars/icarus/research-r6.js",
  "./pillars/icarus/research-r7.js",
  "./pillars/icarus/rules.js",
  "./pillars/kairos/ics.js",
  "./pillars/kairos/room.js",
  "./pillars/kairos/manifest.webmanifest",
  "./pillars/kin/people-seed.js",
  "./pillars/kin/research-r7.js",
  "./pillars/kin/research-r8.js",
  "./pillars/kin/school-calendars.js",
  "./pillars/mythos/draft.js",
  "./pillars/mythos/archive.js",
  "./pillars/mythos/table-engine.js", "./pillars/mythos/table.js", "./pillars/mythos/table.css", "./pillars/mythos/table-stage.js", "./pillars/mythos/capabilities.js", "./pillars/mythos/table-teller.js", "./pillars/mythos/table-genesis.js",   // Mythos Living Table R33.
  /* Highwater (Mythos): the valley, its rules and its pictures, so it plays without a signal */
  "./pillars/mythos/highwater/", "./pillars/mythos/highwater/index.html", "./pillars/mythos/highwater/highwater.css", "./pillars/mythos/highwater/door.webp", "./pillars/mythos/highwater/js/draw.js", "./pillars/mythos/highwater/js/flora.js", "./pillars/mythos/highwater/js/fx.js", "./pillars/mythos/highwater/js/gl.js", "./pillars/mythos/highwater/js/land.js", "./pillars/mythos/highwater/js/main.js", "./pillars/mythos/highwater/js/mesh.js", "./pillars/mythos/highwater/js/models.js", "./pillars/mythos/highwater/js/people.js", "./pillars/mythos/highwater/js/rules.js", "./pillars/mythos/highwater/js/sim.js", "./pillars/mythos/highwater/js/sky.js", "./pillars/mythos/highwater/js/sound.js", "./pillars/mythos/highwater/js/walls.js", "./pillars/mythos/highwater/js/heights.js", "./pillars/mythos/highwater/world/land.bin.gz", "./pillars/mythos/highwater/world/falls.json", "./pillars/mythos/highwater/world/surfaces.webp", "./pillars/mythos/highwater/world/relief.webp",
  /* The Fort (Mythos): the whole game and every town, so it opens without a signal */
  "./pillars/mythos/fort/", "./pillars/mythos/fort/index.html", "./pillars/mythos/fort/fort.css", "./pillars/mythos/fort/hud-phone.css", "./pillars/mythos/fort/chainmap.css", "./pillars/mythos/fort/js/opening-shot.js", "./pillars/mythos/fort/js/chainmap.js", "./pillars/mythos/fort/js/townnews.js", "./pillars/mythos/fort/js/production.js", "./pillars/mythos/fort/js/raid-trial.js", "./pillars/mythos/fort/js/market.js", "./pillars/mythos/fort/js/wonderkit.js", "./pillars/mythos/fort/js/frame.js", "./pillars/mythos/fort/js/mills.js", "./pillars/mythos/fort/js/theater.js", "./pillars/mythos/fort/js/inventory.js", "./pillars/mythos/fort/js/building-inventory.js", "./pillars/mythos/fort/js/defense-rating.js", "./pillars/mythos/fort/js/raid-report.js", "./pillars/mythos/fort/js/extraction.js", "./pillars/mythos/fort/js/presshouse.js", "./pillars/mythos/fort/js/healer.js", "./pillars/mythos/fort/js/harvest.js", "./pillars/mythos/fort/js/grist.js", "./pillars/mythos/fort/js/bakehouse.js", "./pillars/mythos/fort/js/woodyard.js", "./pillars/mythos/fort/js/woodlanding.js", "./pillars/mythos/fort/js/yardstock.js", "./pillars/mythos/fort/js/yardkit.js", "./pillars/mythos/fort/js/woodwatch.js", "./pillars/mythos/fort/js/stonework.js", "./pillars/mythos/fort/js/quarrykit.js", "./pillars/mythos/fort/js/townhall.js", "./pillars/mythos/fort/js/school.js", "./pillars/mythos/fort/js/granary.js", "./pillars/mythos/fort/js/provisions.js", "./pillars/mythos/fort/js/hearths.js", "./pillars/mythos/fort/js/horses.js", "./pillars/mythos/fort/js/minster.js", "./pillars/mythos/fort/js/bookhouse.js", "./pillars/mythos/fort/js/delve.js", "./pillars/mythos/fort/js/menu.js", "./pillars/mythos/fort/js/warn.js", "./pillars/mythos/fort/js/account.js", "./pillars/mythos/fort/js/foreman.js", "./pillars/mythos/fort/js/ledger.js", "./pillars/mythos/fort/js/anew.js", "./pillars/mythos/fort/js/hours.js", "./pillars/mythos/fort/js/map.js", "./pillars/mythos/fort/js/storehouse.js", "./pillars/mythos/fort/js/glasshouse.js", "./pillars/mythos/fort/js/countinghouse.js", "./pillars/mythos/fort/js/butts.js", "./pillars/mythos/fort/js/muster.js", "./pillars/mythos/fort/js/belltower.js", "./pillars/mythos/fort/js/pharos.js", "./pillars/mythos/fort/js/beacon.js", "./pillars/mythos/fort/js/wonder.js", "./pillars/mythos/fort/js/lantern.js", "./pillars/mythos/fort/js/rising.js", "./pillars/mythos/fort/js/lamps.js", "./pillars/mythos/fort/js/hearing.js", "./pillars/mythos/fort/js/lighter.js", "./pillars/mythos/fort/js/laid.js", "./pillars/mythos/fort/js/turf.js", "./pillars/mythos/fort/js/maker.js", "./pillars/mythos/fort/js/maker-worker.js", "./pillars/mythos/fort/js/wardrobe.js", "./pillars/mythos/fort/js/companions.js", "./pillars/mythos/fort/js/nemesis.js", "./pillars/mythos/fort/js/peace.js", "./pillars/mythos/fort/js/court.js", "./pillars/mythos/fort/js/graves.js", "./pillars/mythos/fort/js/winter.js", "./pillars/mythos/fort/js/firewood.js", "./pillars/mythos/fort/js/glassworks.js", "./pillars/mythos/fort/js/fires.js", "./pillars/mythos/fort/js/neighbors.js", "./pillars/mythos/fort/js/bathers.js", "./pillars/mythos/fort/js/bandits.js", "./pillars/mythos/fort/js/cooper.js", "./pillars/mythos/fort/js/joiner.js", "./pillars/mythos/fort/js/gaming.js", "./pillars/mythos/fort/js/firehouse.js", "./pillars/mythos/fort/js/bathhouse.js", "./pillars/mythos/fort/js/baths.js", "./pillars/mythos/fort/js/graveyard.js", "./pillars/mythos/fort/js/falconry.js", "./pillars/mythos/fort/js/kennels.js", "./pillars/mythos/fort/js/dairy.js", "./pillars/mythos/fort/js/smokehouse.js", "./pillars/mythos/fort/js/saltworks.js", "./pillars/mythos/fort/js/cellars.js", "./pillars/mythos/fort/js/goldsmith.js", "./pillars/mythos/fort/js/scriptorium.js", "./pillars/mythos/fort/js/finery.js", "./pillars/mythos/fort/js/timber.js", "./pillars/mythos/fort/js/hunt.js", "./pillars/mythos/fort/js/visit.js", "./pillars/mythos/fort/js/heroglow.js", "./pillars/mythos/fort/js/ropery.js", "./pillars/mythos/fort/js/vices.js", "./pillars/mythos/fort/js/magery.js", "./pillars/mythos/fort/js/heroes.js", "./pillars/mythos/fort/js/spells.js", "./pillars/mythos/fort/js/skies.js", "./pillars/mythos/fort/js/annals.js", "./pillars/mythos/fort/js/book.js", "./pillars/mythos/fort/js/eye.js", "./pillars/mythos/fort/js/pace.js", "./pillars/mythos/fort/js/feet.js", "./pillars/mythos/fort/js/stroll.js", "./pillars/mythos/fort/js/indoors.js", "./pillars/mythos/fort/js/carrier-view.js", "./pillars/mythos/fort/js/trade-view.js", "./pillars/mythos/fort/js/census-view.js", "./pillars/mythos/fort/js/queue-view.js", "./pillars/mythos/fort/js/army-view.js", "./pillars/mythos/fort/js/treasury-view.js",
  "./pillars/mythos/fort/art/detail-art-manifest.json", "./pillars/mythos/fort/art/gemini/59_title.webp", "./pillars/mythos/fort/art/gemini/59_title_phone.webp",
  "./pillars/mythos/fort/art/relief.webp", "./pillars/mythos/fort/art/surfaces.webp", "./pillars/mythos/fort/art/trees-c.webp",
  "./pillars/mythos/fort/art/trees-n.webp", "./pillars/mythos/fort/guest.webmanifest",
  "./pillars/mythos/fort/js/bench.js", "./pillars/mythos/fort/js/blacksmith.js", "./pillars/mythos/fort/js/shopwork.js", "./pillars/mythos/fort/js/bloomery.js",
  "./pillars/mythos/fort/js/burner.js", "./pillars/mythos/fort/js/cottages.js", "./pillars/mythos/fort/js/detailpanel.js",
  "./pillars/mythos/fort/js/overture.js", "./pillars/mythos/fort/js/floors.js", "./pillars/mythos/fort/js/freight.js",
  "./pillars/mythos/fort/js/homestores.js", "./pillars/mythos/fort/js/inspect.js", "./pillars/mythos/fort/js/ironwork.js",
  "./pillars/mythos/fort/js/manor.js", "./pillars/mythos/fort/js/minework.js", "./pillars/mythos/fort/js/plates.js",
  "./pillars/mythos/fort/js/raising.js", "./pillars/mythos/fort/js/roundhouse.js",
  "./pillars/mythos/fort/js/stockyard.js", "./pillars/mythos/fort/js/stores.js", "./pillars/mythos/fort/js/daynight.js", "./pillars/mythos/fort/js/eclipse.js", "./pillars/mythos/fort/js/nightwatch.js", "./pillars/mythos/fort/art/moon.webp",
  "./pillars/mythos/fort/js/winding.js",
  "./pillars/mythos/fort/js/campaign-store.js",
  "./pillars/mythos/fort/js/campaign-border.js",
  "./pillars/mythos/fort/js/crossing.js",
  "./pillars/mythos/fort/js/kingdom-visit.js",
  "./pillars/mythos/fort/js/kingdom-territory.js",
  "./pillars/mythos/fort/js/inactive-home.js",
  "./pillars/mythos/fort/js/campaign.js",
  "./pillars/mythos/fort/js/kingdom-settlement.js",
  "./pillars/mythos/fort/js/kingdom-atlas.js",
  "./pillars/mythos/fort/js/kingdom-chart.js",
  "./pillars/mythos/fort/js/kingdom-council.js",
  "./pillars/mythos/fort/js/kingdom-trade.js",
  "./pillars/mythos/fort/js/kingdom-land.js",
  "./pillars/mythos/fort/js/health-view.js",
  "./pillars/mythos/fort/js/morale-view.js",
  "./pillars/mythos/fort/js/roads-view.js", "./pillars/mythos/fort/js/talk.js", "./pillars/mythos/fort/book.css",
  "./pillars/mythos/fort/js/tempest.js", "./pillars/mythos/fort/js/quicken.js", "./pillars/mythos/fort/js/traders.js",
  "./pillars/mythos/fort/js/guests.js", "./pillars/mythos/fort/js/envoys.js", "./pillars/mythos/fort/js/envoyfolk.js",
  "./pillars/mythos/fort/js/envoycamp.js", "./pillars/mythos/fort/js/serai.js", "./pillars/mythos/fort/js/bazaar.js",
  "./pillars/mythos/fort/js/masters.js", "./pillars/mythos/fort/js/still.js", "./pillars/mythos/fort/js/main.js",
  "./pillars/mythos/fort/js/world.js", "./pillars/mythos/fort/js/wild.js", "./pillars/mythos/fort/js/decor.js",
  "./pillars/mythos/fort/js/woods.js", "./pillars/mythos/fort/js/fellers.js", "./pillars/mythos/fort/js/trades.js",
  "./pillars/mythos/fort/js/works.js", "./pillars/mythos/fort/js/milldrive.js", "./pillars/mythos/fort/js/millhouse.js",
  "./pillars/mythos/fort/js/milliron.js", "./pillars/mythos/fort/js/cloth.js", "./pillars/mythos/fort/js/comforts.js",
  "./pillars/mythos/fort/js/cellar.js", "./pillars/mythos/fort/js/smith.js", "./pillars/mythos/fort/js/kiln.js",
  "./pillars/mythos/fort/js/limekiln.js", "./pillars/mythos/fort/js/masonry.js", "./pillars/mythos/fort/js/dyehouse.js",
  "./pillars/mythos/fort/js/apothecary.js", "./pillars/mythos/fort/js/lord.js", "./pillars/mythos/fort/js/hero.js",
  "./pillars/mythos/fort/js/inside.js", "./pillars/mythos/fort/js/peek.js", "./pillars/mythos/fort/js/husbandry.js",
  "./pillars/mythos/fort/js/deep.js", "./pillars/mythos/fort/js/kit.js", "./pillars/mythos/fort/js/detail.js",
  "./pillars/mythos/fort/js/setout.js", "./pillars/mythos/fort/js/fields.js", "./pillars/mythos/fort/js/arts.js",
  "./pillars/mythos/fort/js/adds.js", "./pillars/mythos/fort/js/estate.js", "./pillars/mythos/fort/js/pets.js",
  "./pillars/mythos/fort/js/journeys.js", "./pillars/mythos/fort/js/lair.js", "./pillars/mythos/fort/js/hideout.js",
  "./pillars/mythos/fort/js/ventures.js", "./pillars/mythos/fort/js/dispatch.js", "./pillars/mythos/fort/js/veterans.js",
  "./pillars/mythos/fort/js/caravan.js", "./pillars/mythos/fort/js/storm.js", "./pillars/mythos/fort/js/show.js",
  "./pillars/mythos/fort/js/glow.js", "./pillars/mythos/fort/js/crops.js", "./pillars/mythos/fort/js/farmhands.js",
  "./pillars/mythos/fort/js/beasts.js", "./pillars/mythos/fort/js/faces.js", "./pillars/mythos/fort/js/goodsheet.js",
  "./pillars/mythos/fort/art/goods.webp", "./pillars/mythos/fort/fonts/grenze-gotisch-latin-wght-normal.woff2", "./pillars/mythos/fort/js/store.js",
  "./pillars/mythos/fort/js/scene.js", "./pillars/mythos/fort/js/glsl.js", "./pillars/mythos/fort/js/land.js",
  "./pillars/mythos/fort/js/photo.js", "./pillars/mythos/fort/js/realm.js", "./pillars/mythos/fort/js/fort-live-ui.js",
  "./pillars/mythos/fort/js/fort-world-civic-ui.js", "./pillars/mythos/fort/js/npc-identity.js", "./pillars/mythos/fort/js/development-rating.js",
  "./pillars/mythos/fort/js/oppressor-regime.js", "./pillars/mythos/fort/js/raids-and-garrison.js", "./pillars/mythos/fort/js/deep-economy-research.js",
  "./pillars/mythos/fort/js/other-lands-influence.js", "./pillars/mythos/fort/js/realism-1300.js", "./pillars/mythos/fort/js/sandbox-and-progression.js",
  "./pillars/mythos/fort/js/world-living-systems.js", "./pillars/mythos/fort/js/civic-society-and-magic.js", "./pillars/mythos/fort/js/forest-ecology.js",
  "./pillars/mythos/fort/js/log-haul-physics.js", "./pillars/mythos/fort/js/opening-founding-ui.js", "./pillars/mythos/fort/js/origin-ledger.js",
  "./pillars/mythos/fort/js/assignment-contract.js", "./pillars/mythos/fort/js/opening-founding.js", "./pillars/mythos/fort/js/opening-arrival-gl.js",
  "./pillars/mythos/fort/js/provisional-config.js", "./pillars/mythos/fort/js/routes.js", "./pillars/mythos/fort/js/traffic.js",
  "./pillars/mythos/fort/js/garrison-counts.js",
  "./pillars/mythos/fort/data/npc-batch-001-manifest.json",
  "./pillars/mythos/fort/js/army.js", "./pillars/mythos/fort/js/crowd.js", "./pillars/mythos/fort/js/camp.js",
  "./pillars/mythos/fort/js/carry.js", "./pillars/mythos/fort/js/cloud.js", "./pillars/mythos/fort/js/plan.js",
  "./pillars/mythos/fort/js/homes.js", "./pillars/mythos/fort/js/sizing.js", "./pillars/mythos/fort/js/site.js",
  "./pillars/mythos/fort/js/sitekit.js", "./pillars/mythos/fort/js/gangs.js", "./pillars/mythos/fort/js/cruck.js",
  "./pillars/mythos/fort/js/front-door.js", "./pillars/mythos/fort/js/made.js", "./pillars/mythos/fort/js/thatch.js",
  "./pillars/mythos/fort/js/crafted.js", "./pillars/mythos/fort/js/villagers.js", "./pillars/mythos/fort/js/townsfolk.js",
  "./pillars/mythos/fort/js/draw.js", "./pillars/mythos/fort/js/site-worker.js", "./pillars/mythos/fort/js/sites.js",
  "./pillars/mythos/fort/js/errands.js", "./pillars/mythos/fort/js/army-gl.js", "./pillars/mythos/fort/js/people.js",
  "./pillars/mythos/fort/js/limbs.js", "./pillars/mythos/fort/js/flora.js", "./pillars/mythos/fort/js/furnish.js",
  "./pillars/mythos/fort/js/walkplan.js", "./pillars/mythos/fort/js/stairs.js", "./pillars/mythos/fort/js/houseplan.js",
  "./pillars/mythos/fort/js/planrooms.js", "./pillars/mythos/fort/js/smallware.js", "./pillars/mythos/fort/js/ruler.js",
  "./pillars/mythos/fort/js/sky.js", "./pillars/mythos/fort/js/models.js", "./pillars/mythos/fort/js/big.js",
  "./pillars/mythos/fort/js/build.js", "./pillars/mythos/fort/js/pieces.js", "./pillars/mythos/fort/js/walls.js",
  "./pillars/mythos/fort/js/ramparts.js", "./pillars/mythos/fort/js/sound.js", "./pillars/mythos/fort/js/music.js",
  "./pillars/mythos/fort/js/goods.js", "./pillars/mythos/fort/js/bills.js", "./pillars/mythos/fort/js/haul.js",
  "./pillars/mythos/fort/js/grades.js", "./pillars/mythos/fort/js/ward.js", "./pillars/mythos/fort/js/takes.js",
  "./pillars/mythos/fort/js/carry-caps.js", "./pillars/mythos/fort/js/camp-raising.js", "./pillars/mythos/fort/js/camp-walkin.js",
  "./pillars/mythos/fort/js/camp-parts.js", "./pillars/mythos/fort/js/camp-gl.js", "./pillars/mythos/fort/js/camp-stock.js",
  "./pillars/mythos/fort/js/camp-life.js", "./pillars/mythos/fort/js/camp-home.js", "./pillars/mythos/fort/js/camp-closing.js", "./pillars/mythos/fort/js/camp-moving.js","./pillars/mythos/fort/js/camp-breaking.js",
  "./pillars/mythos/research-r6.js",
  "./pillars/mythos/research-r7.js",
  "./pillars/observatory/research-r6.js",
  "./pillars/observatory/research-r7.js",
  "./pillars/observatory/room.js",
  "./pillars/odyssey/cities.js",
  "./pillars/odyssey/research-r7.js",
  "./pillars/odyssey/trip.js",
  "./pillars/piano/bossa-ladder.js",
  "./pillars/piano/bossa-view.js",
  "./pillars/piano/follow.js",
  "./pillars/piano/music.js",
  "./pillars/piano/room.js",
  "./pillars/piano/progressions.js",
  "./pillars/piano/research-r6.js",
  "./pillars/piano/sources.js",
  "./pillars/piano/standards.js",
  "./pillars/polis/research-r6.js",
  "./pillars/polis/room.js",
  "./pillars/privacy/brokers-data.js",
  "./pillars/privacy/google-settings.js",
  "./pillars/privacy/google-view.js",
  "./pillars/privacy/registry.js",
  "./pillars/privacy/research-r6.js",
  "./pillars/privacy/research-r7.js",
  "./pillars/records/calc.js",
  "./pillars/records/room.js",
  "./pillars/records/research-r6.js",
  "./pillars/records/research-r7.js",
  "./pillars/records/retention.js",
  "./pillars/records/tax-forms-2026.js",
  "./pillars/records/tax-forms-view.js",
  "./pillars/selling/calc.js",
  "./pillars/selling/room.js",
  "./pillars/selling/pipeline-data.js",
  "./pillars/selling/research-r6.js"
]).concat([
  /* Auto-synced by tools/audit/sw-precache-audit.mjs */
  "./pillars/bastion/data/readiness.json",
  "./pillars/selling/data/fees-nov2026.json"
]).concat([
  /* Auto-synced by tools/audit/sw-precache-audit.mjs */
  "./kit/place.css",
  "./kit/place.js",
  "./pillars/calliope/library/index.js",
  "./pillars/calliope/shelf.js"
]).concat([
  /* Auto-synced by tools/audit/sw-precache-audit.mjs */
  "./pillars/orpheus/harp.js",
  "./pillars/orpheus/room.js",
  "./pillars/orpheus/tunes.js"
]).concat([
  /* Auto-synced by tools/audit/sw-precache-audit.mjs */
  "./pillars/elysium/rest.js"
]).concat([
  /* Auto-synced by tools/audit/sw-precache-audit.mjs */
  "./pillars/academia/lessons/index.js",
  "./pillars/academia/paint.js",
  "./pillars/academia/review.js",
  "./pillars/academia/shelf.js",
  "./pillars/aesthetica/floor/index.js",
  "./pillars/aesthetica/shelf.js",
  "./pillars/aesthetica/shows.js",
  "./pillars/aesthetica/walk.js",
  "./pillars/archimedes/paint.js",
  "./pillars/archimedes/physics.js",
  "./pillars/archimedes/shelf.js",
  "./pillars/chronicle/links/index.js",
  "./pillars/chronicle/reader.js",
  "./pillars/chronicle/shelf.js",
  "./pillars/daedalus/guides.js",
  "./pillars/daedalus/paint.js",
  "./pillars/daedalus/shelf.js",
  "./pillars/daedalus/upkeep.js",
  "./pillars/dionysia/films.js",
  "./pillars/dionysia/house.js",
  "./pillars/iris/paint-model.js",
  "./pillars/iris/paint.js",
  "./pillars/iris/pairs.js",
  "./pillars/iris/shelf.js",
  "./pillars/iris/view.js"
]).concat([
  /* Auto-synced by tools/audit/sw-precache-audit.mjs */
  "./pillars/ambrosia/cookbook.js",
  "./pillars/ambrosia/ink.js",
  "./pillars/ambrosia/shelf.js",
  "./pillars/demeter/almanac.js",
  "./pillars/demeter/botany.js",
  "./pillars/demeter/shelf.js"
]).concat([
  /* Auto-synced by tools/audit/sw-precache-audit.mjs */
  "./pillars/artemis/shelf.js",
  "./pillars/artemis/wild.js",
  "./pillars/artemis/wildink.js",
  "./pillars/kin/family.js",
  "./pillars/kin/pages.js",
  "./pillars/kin/room.css",
  "./pillars/kin/room.js",
  "./pillars/kin/scene.js", "./pillars/kin/tree/walk.js", "./pillars/kin/tree/walk.css", "./pillars/kin/scene/wood.webp",
  "./pillars/artemis/dog-body.webp", "./pillars/artemis/dog-ear.webp", "./pillars/artemis/dog-head.webp", "./pillars/artemis/dog-tail.webp", "./pillars/artemis/yard.webp", "./pillars/kin/scene/lamps.webp", "./pillars/kin/scene/outside.webp", "./pillars/kin/scene/plate.webp", "./pillars/kin/scene/v-ada-91.webp", "./pillars/kin/scene/v-ada-charlie-callie.webp", "./pillars/kin/scene/v-bill-mary.webp", "./pillars/kin/scene/v-bob.webp", "./pillars/kin/scene/v-boys.webp", "./pillars/kin/scene/v-charlie-elizabeth.webp", "./pillars/kin/scene/v-chester-ada.webp", "./pillars/kin/scene/v-claude-maude.webp", "./pillars/kin/scene/v-elizabeth.webp", "./pillars/kin/scene/v-etta.webp", "./pillars/kin/scene/v-glenda.webp", "./pillars/kin/scene/v-joe.webp", "./pillars/kin/scene/v-peter.webp"
]);

// Same game list for the full Hub and guests. A standalone Fort visit only
// installs its own scope, and must never evict the owner's offline shell.
var FORT_ONLY = !!(self.registration && /\/pillars\/mythos\/fort\/$/.test(self.registration.scope));
var CACHE_PREFIX = FORT_ONLY ? "ph-guest-game-" : "prometheus-hub-";
if (FORT_ONLY) {
  CACHE = CACHE.replace("prometheus-hub-", CACHE_PREFIX);
  SHELL = SHELL.filter(function (file) {
    return file.startsWith("./pillars/mythos/fort/") || file.startsWith("./kit/vendor/three/") ||
      file.startsWith("./icons/") || file.startsWith("./deck/fonts/") ||
      ["./deck/access.js","./deck/entrance.css","./deck/entrance.js"].includes(file);
  });
  CRITICAL = Array.from(new Set(SHELL.filter(function(file) {
    // The opening roster should work offline, but a dropped response for
    // these optional biographies must not block installation of the game.
    if (file.endsWith("/data/npc-batch-001-manifest.json")) return false;
    return !file.includes("/art/") || /\/(surfaces|relief|trees-[cn])\.webp$/.test(file);
  })));
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* Gate first: every CRITICAL entry must land or install rejects and
         never reaches skipWaiting. Copy from the previous cache when we
         already hold a file: re-downloading the whole shell (~1000 entries,
         ~320 for a Fort-only scope) on every update starved the boot that
         triggered it on a phone link and stranded the Fort on its loading
         screen (fort241-load1). Only misses hit the network; copied code
         refreshes behind the next boot via stale-while-revalidate. */
      var fill = function (url) {
        return caches.match(url, { ignoreSearch: true }).then(function (hit) {
          return hit ? cache.put(url, hit) : cache.add(url);
        });
      };
      return Promise.all(CRITICAL.map(fill)).then(function () {
        var rest = SHELL.filter(function (url) { return CRITICAL.indexOf(url) === -1; });
        /* Best-effort shell in small batches: firing hundreds of precache
           requests at once can starve the navigation that triggered the
           update on a phone connection, leaving a black screen. */
        var chain = Promise.resolve();
        for (var i = 0; i < rest.length; i += 8) {
          (function (batch) {
            chain = chain.then(function () {
              return Promise.allSettled(batch.map(fill));
            });
          })(rest.slice(i, i + 8));
        }
        return chain;
      });
    }).then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener("activate", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return Promise.all(CRITICAL.map(function (url) { return cache.match(url); }));
  }).then(function (hits) {
    /* Only retire the previous shell once this cache provably holds the
       critical set (guards storage eviction between install and activate);
       until then the old cache stays as the offline fallback that
       caches.match searches. */
    if (hits.some(function (hit) { return !hit; })) return;
    return caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) { return key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE; }).map(function (key) { return caches.delete(key); }));
    });
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (event) {
  var request = event.request; if (request.method !== "GET") return;
  var url = new URL(request.url); if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(new URL(self.registration.scope).pathname) !== 0 &&
      !(FORT_ONLY && SHELL.some(function(file){return new URL(file, self.location.href).pathname === url.pathname;}))) return;
  // Worlds packs have their own verified, bounded cache. Never intercept them,
  // including in the root-scoped loopback proof server.
  if (url.pathname.indexOf("/prometheus-media-worlds/") === 0) return;
  /* the intro films (art/intro/*.mp4, 7-9 MB, 2026-12-07) are never cached here: the browser streams them with range requests */
  if (/\/art\/intro\/[^/]+\.(mp4|webm)$/i.test(url.pathname)) return;
  if (MEDIA_RE.test(url.pathname) && !request.headers.has("range")) {
    event.respondWith(caches.open(MEDIA).then(function (media) {
      return media.match(request).then(function (hit) {
        /* one more try after a short wait before giving up: on a phone's flaky signal (and on the live proofs) a single dropped request
           should not leave a painting or a photo missing */
        var get = function () { return fetch(request).then(function (response) { if (response && response.ok && response.type === "basic") media.put(request, response.clone()).then(function () { return trimMedia(media); }).catch(function () { return trimMedia(media); }); return response; }); };
        var net = get().then(function (response) { return response.ok || hit ? response : new Promise(function (r) { setTimeout(r, 400); }).then(get); })
          .catch(function () { return hit || new Promise(function (r) { setTimeout(r, 400); }).then(get).catch(function () { return caches.match(request).then(function (old) { return old || Response.error(); }); }); });
        if (hit) { event.waitUntil(net.catch(function () {})); return hit; }
        return net;
      });
    }));
    return;
  }
  /* fort235: precached shell code is versioned by CACHE; serve it cache-first
     (stale-while-revalidate) instead of 300 network revalidations per boot. */
  if (/\.(js|css)$/.test(url.pathname)) {
    event.respondWith(caches.match(request, { ignoreSearch: true }).then(function (hit) {
      /* On a hit, hold the revalidation back: firing one no-cache fetch per
         module (~150) at boot competes with the few files that are actually
         missing on a phone link. Refresh behind the boot instead. */
      var net = (hit ? new Promise(function (r) { setTimeout(r, 20000); }) : Promise.resolve())
        .then(function () { return fetch(request, { cache: "no-cache" }); }).then(function (response) {
        if (response && response.ok && response.type === "basic") { var copy = response.clone(); caches.open(CACHE).then(function (cache) { cache.put(request, copy); }); }
        return response;
      });
      if (hit) { event.waitUntil(net.catch(function () {})); return hit; }
      return net.catch(function () { return Response.error(); });
    }));
    return;
  }
  var network = fetch(request, { cache: "no-cache" }).then(function (response) {
    if (response && response.ok && response.type === "basic") { var copy = response.clone(); caches.open(CACHE).then(function (cache) { cache.put(request, copy); }); }
    return response;
  });
  var cached = function () {
    return caches.match(request, { ignoreSearch: true }).then(function (hit) { return hit || (request.mode === "navigate" ? caches.match(FORT_ONLY ? "./pillars/mythos/fort/index.html" : "./index.html") : null); });
  };
  /* Network-first must not mean network-forever: a hung request on a flaky
     phone link previously never reached the cache fallback, so the PWA sat
     black after its splash. After 3.5s serve the cached shell if we have
     one; the network request keeps running and refreshes the cache. */
  event.respondWith(Promise.race([
    network,
    new Promise(function (resolve) { setTimeout(resolve, 3500); }).then(cached)
  ]).then(function (hit) { return hit || network; }).catch(function () {
    return cached().then(function (hit) { return hit || Response.error(); });
  }));
});
