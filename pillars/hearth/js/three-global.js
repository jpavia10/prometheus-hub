/* Hearth: the hub's own Three.js (kit/vendor/three, r170, precached by sw.js so the house works offline),
   set on window.THREE for the classic-script 3D modules in this folder; house3d.js waits for "hearth:three". */
import * as THREE from "../../../kit/vendor/three/build/three.module.min.js";
window.THREE = THREE;
dispatchEvent(new Event("hearth:three"));
