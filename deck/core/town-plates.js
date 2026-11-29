/* Living Town 12-plate multi-condition atmospheric selector & VRAM budget controller.
   Maps solar phase (ph: 0 midnight, 0.25 sunrise, 0.5 noon, 0.75 sunset) and WMO weather
   (rain, snow, fog, storm) to the 12 pixel-aligned 2560x1086 painted town plates in art/realm/plates/. */

export const PLATE_STORE_KEY = "prometheus.town.plate";

export const TOWN_PLATES = [
  { id: "dawn", label: "Dawn · Rose Horizon & Morning Mist", file: "plates/dawn.webp" },
  { id: "midday", label: "Midday · Crisp Azure Daylight", file: "plates/midday.webp" },
  { id: "golden", label: "Golden Hour · Amber Ridge Light", file: "plates/golden.webp" },
  { id: "dusk", label: "Dusk · Violet Twilight & First Lamps", file: "plates/dusk.webp" },
  { id: "night", label: "Clear Night · Starlight & Lit Windows", file: "plates/night.webp" },
  { id: "rain-day", label: "Daytime Rain · Overcast Wet Slate", file: "plates/rain-day.webp" },
  { id: "rain-night", label: "Night Rain · Lamp Halos & Silver Curtains", file: "plates/rain-night.webp" },
  { id: "fog-day", label: "Daytime Fog · Mountain Valley Mist", file: "plates/fog-day.webp" },
  { id: "fog-night", label: "Night Fog · Amber Window Bloom", file: "plates/fog-night.webp" },
  { id: "snow-day", label: "Daytime Snow · Blanketed Roofs & Peaks", file: "plates/snow-day.webp" },
  { id: "snow-night", label: "Night Snow · Wintry Indigo & Warm Hearths", file: "plates/snow-night.webp" },
  { id: "storm-night", label: "Night Supercell · Lightning Over the Peaks", file: "plates/storm-night.webp" }
];

const BY_ID = Object.fromEntries(TOWN_PLATES.map((p) => [p.id, p]));

const SKY_PRESETS = {
  dawn: { ph: 0.255, cloud: 0.12, rain: 0, snow: 0, storm: 0, fog: 0.18, wind: 0.08 },
  midday: { ph: 0.5, cloud: 0.08, rain: 0, snow: 0, storm: 0, fog: 0, wind: 0.1 },
  golden: { ph: 0.7, cloud: 0.15, rain: 0, snow: 0, storm: 0, fog: 0, wind: 0.08 },
  dusk: { ph: 0.76, cloud: 0.18, rain: 0, snow: 0, storm: 0, fog: 0.05, wind: 0.08 },
  night: { ph: 0.02, cloud: 0.05, rain: 0, snow: 0, storm: 0, fog: 0, wind: 0.06 },
  "rain-day": { ph: 0.48, cloud: 0.9, rain: 0.8, snow: 0, storm: 0, fog: 0.12, wind: 0.35 },
  "rain-night": { ph: 0.04, cloud: 0.92, rain: 0.82, snow: 0, storm: 0, fog: 0.15, wind: 0.38 },
  "fog-day": { ph: 0.45, cloud: 0.65, rain: 0, snow: 0, storm: 0, fog: 0.88, wind: 0.05 },
  "fog-night": { ph: 0.03, cloud: 0.7, rain: 0, snow: 0, storm: 0, fog: 0.9, wind: 0.05 },
  "snow-day": { ph: 0.48, cloud: 0.82, rain: 0, snow: 0.85, storm: 0, fog: 0.16, wind: 0.22 },
  "snow-night": { ph: 0.04, cloud: 0.85, rain: 0, snow: 0.85, storm: 0, fog: 0.18, wind: 0.24 },
  "storm-night": { ph: 0.04, cloud: 1, rain: 1, snow: 0, storm: 1, fog: 0.12, wind: 0.72 }
};

export function skyPresetForPlate(id) {
  return SKY_PRESETS[id] ? { ...SKY_PRESETS[id] } : null;
}

export function getSavedPlatePin(storage = typeof localStorage !== "undefined" ? localStorage : null) {
  try {
    const v = storage && storage.getItem(PLATE_STORE_KEY);
    return v && BY_ID[v] ? v : "auto";
  } catch {
    return "auto";
  }
}

export function setSavedPlatePin(id, storage = typeof localStorage !== "undefined" ? localStorage : null) {
  const clean = id && BY_ID[id] ? id : "auto";
  try {
    if (storage) {
      if (clean === "auto") storage.removeItem(PLATE_STORE_KEY);
      else storage.setItem(PLATE_STORE_KEY, clean);
    }
  } catch { /* ignore */ }
  return clean;
}

/** Pure selector: returns { id, file, label, baseMix } for live sky or manual pin. */
export function selectTownPlate(sky = {}, pin = "auto") {
  if (pin && pin !== "auto" && BY_ID[pin]) {
    return { ...BY_ID[pin], baseMix: 0.88, pinned: true };
  }
  const ph = typeof sky.ph === "number" ? sky.ph : 0.5;
  const isDay = ph >= 0.23 && ph <= 0.77;
  let id = "midday";
  if ((sky.storm || 0) >= 0.45) id = "storm-night";
  else if ((sky.snow || 0) >= 0.35) id = isDay ? "snow-day" : "snow-night";
  else if ((sky.fog || 0) >= 0.45) id = isDay ? "fog-day" : "fog-night";
  else if ((sky.rain || 0) >= 0.30) id = isDay ? "rain-day" : "rain-night";
  else if (ph >= 0.20 && ph < 0.31) id = "dawn";
  else if (ph >= 0.31 && ph < 0.65) id = "midday";
  else if (ph >= 0.65 && ph < 0.735) id = "golden";
  else if (ph >= 0.735 && ph < 0.81) id = "dusk";
  else id = "night";

  return { ...BY_ID[id], baseMix: 0.82, pinned: false };
}

/** Feathers the 2560px atmospheric plate gently at deep 6K macro zoom so 6144px line crispness shines through. */
export function effectivePlateMix(baseMix, zoom = 1, is6k = false) {
  const m = Math.max(0, Math.min(1, Number(baseMix) || 0));
  if (!is6k || zoom <= 2.0) return m;
  const keep = Math.max(0.42, Math.min(1, 1 - (zoom - 2.0) * 0.25));
  return +(m * keep).toFixed(4);
}

/** VRAM budget manager: owns at most ONE auxiliary GL texture (so IMG + PLT <= 2 colour plates total) and deletes on cleanup. */
export function createPlateSlot(gl, unitIndex = 4, gl2 = false) {
  if (!gl) return { activeCount: () => 0, upload() {}, dispose() {} };
  let tex = gl.createTexture();
  let alive = 1;
  gl.activeTexture(gl.TEXTURE0 + unitIndex);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([3, 4, 10, 255]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  return {
    activeCount: () => alive,
    texture: () => tex,
    upload(im) {
      if (!tex || !alive || !im) return false;
      gl.activeTexture(gl.TEXTURE0 + unitIndex);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      if (gl2) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      }
      return true;
    },
    dispose() {
      if (tex && alive) {
        try { gl.deleteTexture(tex); } catch { /* context already lost */ }
        tex = null;
        alive = 0;
      }
    }
  };
}
