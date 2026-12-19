// Lights in the 42 room paintings that the shared cue map (worlds/interior-cues@2) does not list.
// Native 1774 x 887 pixels: [x, y, radius, kind]. Placed by eye on 18 Dec 2026. Every other lit lamp,
// candle and fire in the rooms is already a cue-map wick and animates through the compositor.
export const ROOM_LIGHTS = Object.freeze({
  // The reading lamp's glowing shade beside the bookcase.
  calliope: Object.freeze([[410, 318, 9, "lamp"]]),
  // A small flame in the bowl on the mantel, and a lit window in the model house.
  hearth: Object.freeze([[273, 193, 3.5, "lantern"], [986, 354, 2.2, "lamp"]]),
  // Lit arcades on the far hillside at night.
  observatory: Object.freeze([[1030, 531, 2.5, "twinkle"], [1137, 531, 2.5, "twinkle"]]),
});
