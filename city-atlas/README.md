# City atlas stage 2 — interim release candidate

One city, nine districts and forty-two exterior plates. Existing 29 app routes remain intact; thirteen are planned and unlinked. All forty-two interiors are pending; the entry detail card opens an existing app directly, not an invented interior. The First Fire is Astra's temporary intro, preserved as a separable component. No pillar internals are modified.

The logical coordinate spaces stay fixed: city 2896 × 1448, district and exterior 1774 × 887. Native image resolution is independent of these coordinates. Preserve framing and aspect ratio on future 8192 × 4096 remasters; do not rescale anchor positions or spans. Keep source PNGs archived. Runtime WebP exteriors retain the original native dimensions and provenance. Higher-resolution variants should be delivered progressively rather than preloading forty-two full-size textures; the current interim viewer lazy-loads exteriors and releases departed districts/exteriors.

Verification: original archive integrity and source dimensions, static syntax and asset checks; actual local browser navigation blocked by environment policy. Run full CI and tools/review/city_release.py against the real checkout. Stage 2 and First Fire together are not yet certified. Do not merge until verified.
