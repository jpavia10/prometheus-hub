/* Mythos capability registry for the page, the same data as capabilities.json (that file is the source; proofs/unit/mythos-r2.test.mjs
   checks the two are identical). Loaded as a script so the table never fetches anything while it plays. */
(function (root) { root.MYTHOS_CAPABILITIES = {
 "format": "prometheus.mythos.capabilities",
 "version": 2,
 "note": "What the Mythos table can show or play, for authors and for any storyteller (the offline loom, a model on the device, or an answer pasted from another AI). present() and the storyteller choose cues only from this list; an id that isn't here is dropped with a reason, and parameters are held to the limits given here. status available means the table implements it now; planned means another provider owns it, and the table uses the named fallback (or drops the cue) until that provider is detected on the page. lifetime scene means the cue describes how the scene stands while its condition holds; once means it plays for the entry just kept; turn means it stays until the next turn. motion says what happens for a reader who asked for reduced motion: same, still (one still frame) or skip. Cues never change the world.",
 "capabilities": [
  {
   "id": "light.mood",
   "provider": "mythos",
   "status": "available",
   "kind": "light",
   "describe": "Tints the table's light.",
   "params": {
    "tone": {
     "type": "enum",
     "options": [
      "warm",
      "cold",
      "eerie",
      "bright",
      "dark",
      "ember"
     ],
     "default": "warm"
    }
   },
   "lifetime": "scene",
   "motion": "same"
  },
  {
   "id": "light.candle",
   "provider": "mythos",
   "status": "available",
   "kind": "light",
   "describe": "A candle flicker at the edge of the table.",
   "params": {
    "warmth": {
     "type": "number",
     "min": 0,
     "max": 1,
     "default": 0.6
    }
   },
   "lifetime": "scene",
   "motion": "still"
  },
  {
   "id": "weather",
   "provider": "mythos",
   "status": "available",
   "kind": "particles",
   "describe": "Weather drawn over the backdrop.",
   "params": {
    "kind": {
     "type": "enum",
     "options": [
      "none",
      "rain",
      "snow",
      "mist",
      "embers",
      "stars",
      "ash"
     ],
     "default": "mist"
    },
    "strength": {
     "type": "number",
     "min": 0,
     "max": 1,
     "default": 0.5
    }
   },
   "lifetime": "scene",
   "motion": "still"
  },
  {
   "id": "card.event",
   "provider": "mythos",
   "status": "available",
   "kind": "card",
   "describe": "Deals the waiting event onto the table as a card with its choices.",
   "lifetime": "once",
   "motion": "skip"
  },
  {
   "id": "seal.quest",
   "provider": "mythos",
   "status": "available",
   "kind": "flourish",
   "describe": "Presses a seal over a completed quest.",
   "lifetime": "once",
   "motion": "skip"
  },
  {
   "id": "pulse.rule",
   "provider": "mythos",
   "status": "available",
   "kind": "flourish",
   "describe": "A brief pulse on the values a world rule just moved.",
   "lifetime": "once",
   "motion": "skip"
  },
  {
   "id": "dice.tumble",
   "provider": "mythos",
   "status": "available",
   "kind": "flourish",
   "describe": "Dice tumble and settle on the logged result.",
   "lifetime": "once",
   "motion": "skip"
  },
  {
   "id": "transition.fade",
   "provider": "mythos",
   "status": "available",
   "kind": "transition",
   "describe": "A soft cross-fade of the backdrop.",
   "params": {
    "ms": {
     "type": "number",
     "min": 0,
     "max": 2000,
     "default": 600
    }
   },
   "lifetime": "once",
   "motion": "skip"
  },
  {
   "id": "transition.rewind",
   "provider": "mythos",
   "status": "available",
   "kind": "transition",
   "describe": "The page runs back briefly when a turn is undone.",
   "lifetime": "once",
   "motion": "skip"
  },
  {
   "id": "sound.tone",
   "provider": "mythos",
   "status": "available",
   "kind": "sound",
   "describe": "A short synthesized tone, only when the player has turned sound on.",
   "params": {
    "tone": {
     "type": "enum",
     "options": [
      "chime",
      "dice",
      "fanfare",
      "low",
      "wind"
     ],
     "default": "chime"
    }
   },
   "lifetime": "once",
   "motion": "same"
  },
  {
   "id": "transition.travel",
   "provider": "grok",
   "status": "planned",
   "kind": "transition",
   "adapter": "window.PK_TRANSITIONS.play",
   "fallback": "transition.fade",
   "describe": "A cinematic move between places, coordinated with Grok's transition work.",
   "params": {
    "style": {
     "type": "enum",
     "options": [
      "voyage",
      "descent",
      "dream",
      "cut"
     ],
     "default": "voyage"
    }
   },
   "lifetime": "once",
   "motion": "skip"
  },
  {
   "id": "atmosphere.scene",
   "provider": "carbon",
   "status": "planned",
   "kind": "ambience",
   "adapter": "window.PK_ATMOSPHERE.setScene",
   "fallback": "weather",
   "describe": "Carbon's shared ambient atmosphere engine (sound and environment) for the current scene.",
   "params": {
    "preset": {
     "type": "string"
    },
    "intensity": {
     "type": "number",
     "min": 0,
     "max": 1,
     "default": 0.5
    }
   },
   "lifetime": "scene",
   "motion": "same"
  },
  {
   "id": "backdrop.scene",
   "provider": "mythos",
   "status": "available",
   "kind": "background",
   "lifetime": "scene",
   "motion": "same",
   "describe": "Paints the table's backdrop in a palette, over the Mythos art. The art shows through; glow sets how strongly the palette lights it.",
   "params": {
    "palette": {
     "type": "enum",
     "options": [
      "night-sea",
      "dusk",
      "dawn",
      "storm",
      "forest",
      "cavern",
      "desert",
      "frost",
      "void",
      "gold-hall"
     ],
     "default": "dusk"
    },
    "glow": {
     "type": "number",
     "min": 0,
     "max": 1,
     "default": 0.5
    }
   }
  },
  {
   "id": "map.focus",
   "provider": "mythos",
   "status": "available",
   "kind": "map",
   "lifetime": "once",
   "motion": "still",
   "describe": "Draws the eye to one place on the map. A name that isn't a place in this world does nothing.",
   "params": {
    "place": {
     "type": "string",
     "max": 80
    }
   }
  },
  {
   "id": "ui.banner",
   "provider": "mythos",
   "status": "available",
   "kind": "interface",
   "lifetime": "once",
   "motion": "same",
   "describe": "A short title across the top of the story, like a chapter heading or an omen. Plain text only, read aloud politely.",
   "params": {
    "text": {
     "type": "string",
     "max": 60
    },
    "tone": {
     "type": "enum",
     "options": [
      "chapter",
      "omen",
      "triumph",
      "quiet"
     ],
     "default": "chapter"
    }
   }
  },
  {
   "id": "ui.offers",
   "provider": "mythos",
   "status": "available",
   "kind": "interaction",
   "lifetime": "turn",
   "motion": "same",
   "describe": "Up to three next moves shown by the input. Tapping one only previews it as an ordinary turn; nothing is kept until the player confirms.",
   "params": {
    "first": {
     "type": "string",
     "max": 80
    },
    "second": {
     "type": "string",
     "max": 80
    },
    "third": {
     "type": "string",
     "max": 80
    }
   }
  },
  {
   "id": "effect.ripple",
   "provider": "mythos",
   "status": "available",
   "kind": "effect",
   "lifetime": "once",
   "motion": "skip",
   "describe": "A ring of light across the story, for a moment that lands.",
   "params": {
    "color": {
     "type": "enum",
     "options": [
      "gold",
      "cyan",
      "violet",
      "ember"
     ],
     "default": "gold"
    }
   }
  },
  {
   "id": "effect.quake",
   "provider": "mythos",
   "status": "available",
   "kind": "effect",
   "lifetime": "once",
   "motion": "skip",
   "describe": "The scene shakes, for impacts and upheavals.",
   "params": {
    "strength": {
     "type": "number",
     "min": 0,
     "max": 1,
     "default": 0.4
    }
   }
  },
  {
   "id": "transition.chapter",
   "provider": "grok",
   "status": "planned",
   "kind": "transition",
   "lifetime": "once",
   "motion": "skip",
   "adapter": "window.PK_TRANSITIONS.play",
   "fallback": "transition.fade",
   "describe": "A cinematic break between chapters, coordinated with Grok's transition work.",
   "params": {
    "style": {
     "type": "enum",
     "options": [
      "curtain",
      "ink",
      "dawn",
      "shatter"
     ],
     "default": "curtain"
    }
   }
  },
  {
   "id": "sound.ambience",
   "provider": "carbon-audio",
   "status": "planned",
   "kind": "sound",
   "lifetime": "scene",
   "motion": "same",
   "adapter": "window.PK_ATMOSPHERE.setAmbience",
   "describe": "A continuous sound bed for the scene, played through Carbon's shared atmosphere and audio-focus runtime. Mythos plays no bed of its own.",
   "params": {
    "bed": {
     "type": "enum",
     "options": [
      "sea",
      "wind",
      "fire",
      "rain",
      "cave",
      "city",
      "silence"
     ],
     "default": "wind"
    },
    "level": {
     "type": "number",
     "min": 0,
     "max": 1,
     "default": 0.4
    }
   }
  }
 ],
 "adapters": {
  "note": "How shared engines plug in. Mythos only calls these when they exist on the page, never creates them, and treats any error as the provider's own. Proposed contracts for Carbon and Grok to confirm.",
  "carbon": {
   "global": "PK_ATMOSPHERE",
   "detect": "typeof PK_ATMOSPHERE.setScene === 'function'",
   "calls": {
    "setScene": "({ preset: string, intensity: number 0..1, owner: 'mythos', fictional: true }) -> void",
    "release": "({ owner: 'mythos' }) -> void, optional: hands the shared atmosphere back to what Prometheus was showing (its real-world context) when the player leaves the table"
   },
   "owns": "the shared atmosphere"
  },
  "carbon-audio": {
   "global": "PK_ATMOSPHERE",
   "detect": "typeof PK_ATMOSPHERE.setAmbience === 'function'",
   "calls": {
    "setAmbience": "({ bed: string, level: number 0..1, owner: 'mythos' }) -> void"
   },
   "owns": "the shared audio-focus runtime and every continuous sound bed"
  },
  "grok": {
   "global": "PK_TRANSITIONS",
   "detect": "typeof PK_TRANSITIONS.play === 'function'",
   "calls": {
    "play": "({ style: string }) -> void"
   },
   "owns": "cinematic transitions"
  }
 }
}; })(typeof self !== "undefined" ? self : this);
