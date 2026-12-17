import test from "node:test";
import assert from "node:assert/strict";
import {failedNavigationRecovered} from "../../lab/transitions/test/failure-policy.mjs";
const a={url:"/prometheus-hub/",veils:0,overlays:0,usable:true};
const b={url:"/prometheus-hub/pillars/polis/",title:"503"};
test("failed navigation may normalize to the actual hub or remain on its candidate route",()=>{
 assert.equal(failedNavigationRecovered(a,b),true);
 assert.equal(failedNavigationRecovered({...a,url:"/prometheus-hub/lab/integration/"},b),true);
});
test("failed navigation rejects wrong route, stale veil, unusable shell and wrong error page",()=>{
 for(const bad of [{url:"/unrelated/"},{url:"/prometheus-hub/pillars/garage/"},{veils:1},{overlays:1},{usable:false}])assert.equal(failedNavigationRecovered({...a,...bad},b),false);
 for(const bad of [{title:"404"},{url:"/prometheus-hub/pillars/garage/"}])assert.equal(failedNavigationRecovered(a,{...b,...bad}),false);
});
