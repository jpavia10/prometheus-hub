/* Optional public reference resources must never hold the classic deck at boot.
   A deadline covers the complete operation, including response body parsing. */
export const BOOT_RESOURCE_MS = 6000;
export function boundedResource(run, fallback, {
  timeoutMs=BOOT_RESOURCE_MS,
  makeController=()=>new AbortController(),
  schedule=(fn,ms)=>setTimeout(fn,ms),
  cancel=timer=>clearTimeout(timer),
}={}) {
  const controller=makeController();
  return new Promise(resolve=>{
    let done=false,timer;
    const finish=value=>{
      if(done)return;
      done=true;cancel(timer);resolve(value);
    };
    timer=schedule(()=>{
      finish(fallback);
      try{controller.abort();}catch{}
    },timeoutMs);
    Promise.resolve().then(()=>done?fallback:run(controller.signal))
      .then(finish,()=>finish(fallback));
  });
}
