/* Section 4 — Cheap Fake Physics for Tree-Falling & Rope/Oxen/Log Haul.
   Provides deterministic kinematics without a heavy physics engine:
   - Tree fall: gravity lean acceleration, branch sway, ground bounce & dust trigger.
   - Rope/oxen/log haul: non-rigid rope tension & catenary sag, log yaw lag and
     wide swing on turns, ground friction/catching, dust intensity, and oxen strain.
   Final 3D animation polish remains Claude's lane; this is the engineering contract. */

export function createTreeFallState({ treeId, fallDirRad = 0 } = {}) {
  return {
    treeId,
    fallDirRad,
    angleRad: 0, // 0 = upright, PI/2 = flat on ground
    angVel: 0.15,
    branchSway: 0,
    bounced: false,
    dustBurst: 0,
    settled: false,
    elapsed: 0,
  };
}

export function stepTreeFall(state, dt = 0.05) {
  if (state.settled || !(dt > 0)) return state;
  state.elapsed += dt;
  const gravityTorque = 2.6 * Math.sin(Math.max(0.12, state.angleRad));
  state.angVel += gravityTorque * dt;
  state.angleRad += state.angVel * dt;
  state.branchSway = Math.sin(state.elapsed * 9.5) * Math.max(0, 1 - state.angleRad / (Math.PI / 2)) * 0.25;

  const ground = Math.PI / 2;
  if (state.angleRad >= ground) {
    state.angleRad = ground;
    if (!state.bounced) {
      state.bounced = true;
      state.angVel = -Math.abs(state.angVel) * 0.22; // ground bounce
      state.dustBurst = 1.0;
    } else {
      state.angVel = -Math.abs(state.angVel) * 0.22;
      if (Math.abs(state.angVel) < 0.2) {
        state.angVel = 0;
        state.settled = true;
      }
      state.dustBurst = Math.max(0, state.dustBurst - dt * 2.5);
    }
  } else if (state.dustBurst > 0) {
    state.dustBurst = Math.max(0, state.dustBurst - dt * 2.0);
  }
  return state;
}

export function createOxenLogHaulRig({
  oxenPos = [0, 0],
  oxenHeading = 0,
  ropeLength = 2.2,
  logMass = 1.0,
  baseSpeed = 2.2,
} = {}) {
  const logPos = [
    oxenPos[0] - Math.cos(oxenHeading) * ropeLength,
    oxenPos[1] - Math.sin(oxenHeading) * ropeLength,
  ];
  return {
    oxenPos: [...oxenPos],
    oxenHeading,
    logPos,
    logYaw: oxenHeading,
    ropeLength,
    ropeTension: 0,
    ropeSag: 0,
    logMass,
    baseSpeed,
    oxenStrain: 0,
    effectiveSpeed: baseSpeed,
    dustIntensity: 0,
  };
}

export function stepOxenLogHaul(rig, { targetHeading = rig.oxenHeading, terrainRoughness = 0.2, slope = 0, dt = 0.05 } = {}) {
  if (!(dt > 0)) return rig;

  /* Smooth oxen turn toward targetHeading */
  let diff = targetHeading - rig.oxenHeading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  rig.oxenHeading += Math.max(-1.8 * dt, Math.min(1.8 * dt, diff));

  /* Strain from log mass, ground friction, and uphill slope slows oxen */
  const friction = 0.35 + terrainRoughness * 0.45 + Math.max(0, slope) * 0.6;
  rig.oxenStrain = Math.min(1, +(rig.logMass * friction).toFixed(3));
  rig.effectiveSpeed = +(rig.baseSpeed / (1 + rig.oxenStrain * 0.65)).toFixed(3);

  /* Advance oxen */
  rig.oxenPos[0] += Math.cos(rig.oxenHeading) * rig.effectiveSpeed * dt;
  rig.oxenPos[1] += Math.sin(rig.oxenHeading) * rig.effectiveSpeed * dt;

  /* Non-rigid rope constraint: log lags behind and swings wide on turns */
  const dx = rig.oxenPos[0] - rig.logPos[0];
  const dy = rig.oxenPos[1] - rig.logPos[1];
  const dist = Math.hypot(dx, dy);

  if (dist > rig.ropeLength) {
    const pull = dist - rig.ropeLength;
    const nx = dx / dist;
    const ny = dy / dist;
    /* Ground catching/drag dampens pull slightly so rope stays visibly under tension */
    const slip = Math.max(0.5, 1 - terrainRoughness * 0.2);
    rig.logPos[0] += nx * pull * slip;
    rig.logPos[1] += ny * pull * slip;
    rig.ropeTension = Math.min(1, +(pull * 2.5 + rig.oxenStrain * 0.5).toFixed(3));
    rig.ropeSag = 0;

    /* Log yaw lags smoothly toward pull vector (creates realistic wide tail swing on turns) */
    const pullAngle = Math.atan2(ny, nx);
    let yawDiff = pullAngle - rig.logYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    rig.logYaw += yawDiff * Math.min(1, dt * 3.2);
    rig.dustIntensity = Math.min(1, +(rig.effectiveSpeed * friction * 0.45).toFixed(3));
  } else {
    rig.ropeTension = 0;
    rig.ropeSag = +((rig.ropeLength - dist) * 0.45).toFixed(3);
    rig.dustIntensity = 0;
  }

  return rig;
}
