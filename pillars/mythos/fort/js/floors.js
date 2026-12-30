/* The grid is a view of the existing plan. A number always refers to the same
   ground cell, even when it is obscured by a taller wing in the perspective view. */
import {cellsOf, readPlan, isCore, isWing, YARD, CORE, MAXH, goodPlan, writePlan} from "./plan.js";
import {coreFor} from "./pieces.js";

export function floorsLabel(t) {
  const values = cellsOf(t).map(c=>c[2]).filter(isWing);
  if (!values.length) return "";
  const min = Math.min(...values), max = Math.max(...values);
  return min === max ? ["","one floor","two floors","three floors"][max] : min + "–" + max + " floors";
}

export function nextFloor(type, t, i, j) {
  const p=readPlan(t), value=p.at(i,j);
  if (!value || value===YARD || !goodPlan(t,coreFor(type))) return null;
  if (isCore(value)) {
    // A mill, keep or market may only rise on one continuous foundation.
    for (const row of p.rows) for (let x=0;x<row.length;x++)
      if (isCore(row[x])) row[x] = CORE + (value-CORE+1) % (MAXH+1);
  } else p.rows[j][i] = value % MAXH + 1;
  const result = writePlan(p.rows);
  return goodPlan(result,coreFor(type)) ? result : null;
}

export function floorEditor(el,type,t,apply,close) {
  const p=readPlan(t), core=cellsOf(t).some(c=>isCore(c[2]));
  const grid=el("div",{class:"levels",role:"group","aria-label":"Floors by tile"});
  grid.style.gridTemplateColumns="repeat("+p.w+", 44px)";
  p.rows.forEach((row,j)=>row.forEach((v,i)=>{
    if (!v || v===YARD) {
      grid.append(el("span",{class:v?"garden":"",title:v?"Open yard":""}, v?"✣":""));
      return;
    }
    const key=i+"-"+j, fixed=isCore(v), height=fixed?v-CORE:v;
    const label=fixed ? "Whole building, "+height+" extra floors below"
      : "Row "+(j+1)+", column "+(i+1)+", "+height+(height===1?" floor":" floors");
    const button=el("button",{type:"button","data-tile":key,"data-h":height,
      "aria-label":label+". Change to "+(fixed?(height+1)%4:height%3+1),
      onclick:()=>apply(nextFloor(type,t,i,j), key)},(fixed?"+":"")+height);
    grid.append(button);
  }));
  return el("div",{class:"floor-edit"},grid,
    el("div",{},el("b",{},"Floor plan"),el("p",{},core?"Tap + to lift the entire building. Wings change one tile at a time.":"Tap a tile to cycle through 1, 2 and 3 floors. Yards stay open."),
    el("button",{type:"button",class:"tog",onclick:close},"Done")));
}
