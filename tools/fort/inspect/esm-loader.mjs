/* Minimal Node 18 ESM loader for repo .js modules that use ESM syntax without
   a local package.json "type": "module". Unused on Node 20.12+/22+. */
export async function load(url, context, nextLoad) {
  if (
    (url.includes("/pillars/mythos/fort/js/") || url.includes("/kit/vendor/three/")) &&
    url.endsWith(".js")
  ) {
    return nextLoad(url, { ...context, format: "module" });
  }
  return nextLoad(url, context);
}
