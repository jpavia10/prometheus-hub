/* Mythos capability registry for the page, the same data as capabilities.json (that file is the source; proofs/unit/mythos-r2.test.mjs
   checks the two are identical). Loaded as a script so the table never fetches anything while it plays. */
(function (root) { root.MYTHOS_CAPABILITIES = {
 "format": "prometheus.mythos.capabilities",
 "version": 1,
 "note": "What the Mythos table can show or play. present() and the storyteller choose cues only from this list. status available means the table implements it now; planned means another provider owns it and the table uses the named fallback until that provider is detected on the page.",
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
   }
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
   }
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
   }
  },
  {
   "id": "card.event",
   "provider": "mythos",
   "status": "available",
   "kind": "card",
   "describe": "Deals the waiting event onto the table as a card with its choices."
  },
  {
   "id": "seal.quest",
   "provider": "mythos",
   "status": "available",
   "kind": "flourish",
   "describe": "Presses a seal over a completed quest."
  },
  {
   "id": "pulse.rule",
   "provider": "mythos",
   "status": "available",
   "kind": "flourish",
   "describe": "A brief pulse on the values a world rule just moved."
  },
  {
   "id": "dice.tumble",
   "provider": "mythos",
   "status": "available",
   "kind": "flourish",
   "describe": "Dice tumble and settle on the logged result."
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
   }
  },
  {
   "id": "transition.rewind",
   "provider": "mythos",
   "status": "available",
   "kind": "transition",
   "describe": "The page runs back briefly when a turn is undone."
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
   }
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
   }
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
   }
  }
 ]
}; })(typeof self !== "undefined" ? self : this);
