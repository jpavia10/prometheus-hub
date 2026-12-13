/* Preserve existing deck deep links, proof parameters and PWA shortcuts. */
(function(){const p=new URLSearchParams(location.search);const legacy=Boolean(location.hash)||[...p.keys()].some(k=>['now','home','demo','nosweep','sweep','sky','wx','boot','legacy'].includes(k));window.__prometheusLegacyRoute=legacy;if(legacy)location.replace('legacy.html'+location.search+location.hash)})();
