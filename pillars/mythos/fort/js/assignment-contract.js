/* Building <-> Worker Assignment & Blocked-Fallback Contract (Section 1, Core Law 4).
   Enforces:
   - Each building has explicit assigned person IDs (zero workers => zero output).
   - If an assigned person dies or leaves, they are immediately unassigned (vacancy).
   - When a producer halts at internal capacity, its workers fall back to the idle
     pool (hauling, loose pickup).
   - When the blockage clears, fallback workers finish their current trip first,
     then return to their assigned building. */

export const ASSIGNMENT_SCHEMA_VERSION = 1;

export class AssignmentRegistry {
  constructor() {
    this.byBuilding = new Map(); // buildingId -> Set(personId)
    this.byPerson = new Map(); // personId -> { buildingId, state: "assigned"|"fallback_idle"|"fallback_on_trip", returnPending: boolean }
  }

  assign(buildingId, personId) {
    if (!buildingId || !personId) return false;
    this.unassignPerson(personId);
    let set = this.byBuilding.get(buildingId);
    if (!set) {
      set = new Set();
      this.byBuilding.set(buildingId, set);
    }
    set.add(personId);
    this.byPerson.set(personId, { buildingId, state: "assigned", returnPending: false });
    return true;
  }

  unassignPerson(personId) {
    const rec = this.byPerson.get(personId);
    if (!rec) return false;
    const set = this.byBuilding.get(rec.buildingId);
    if (set) {
      set.delete(personId);
      if (set.size === 0) this.byBuilding.delete(rec.buildingId);
    }
    this.byPerson.delete(personId);
    return true;
  }

  /* Core Law 4: when an assigned person dies, nobody is assigned anymore */
  onWorkerDeath(personId) {
    return this.unassignPerson(personId);
  }

  /* Core Law 4: blocked/at-capacity producer releases workers to idle pool */
  onBuildingHalted(buildingId) {
    const set = this.byBuilding.get(buildingId);
    if (!set) return [];
    const released = [];
    for (const pid of set) {
      const rec = this.byPerson.get(pid);
      if (rec && rec.state === "assigned") {
        rec.state = "fallback_idle";
        rec.returnPending = false;
        released.push(pid);
      }
    }
    return released;
  }

  /* Idle worker takes a hauling/pickup trip while their home building is halted */
  startFallbackTrip(personId) {
    const rec = this.byPerson.get(personId);
    if (!rec || rec.state !== "fallback_idle") return false;
    rec.state = "fallback_on_trip";
    return true;
  }

  /* Core Law 4: when blockage clears, idle workers return immediately, while
     workers mid-trip finish their current trip first and then return */
  onBuildingResumed(buildingId) {
    const set = this.byBuilding.get(buildingId);
    if (!set) return { returnedNow: [], finishTripFirst: [] };
    const returnedNow = [];
    const finishTripFirst = [];
    for (const pid of set) {
      const rec = this.byPerson.get(pid);
      if (!rec) continue;
      if (rec.state === "fallback_idle") {
        rec.state = "assigned";
        rec.returnPending = false;
        returnedNow.push(pid);
      } else if (rec.state === "fallback_on_trip") {
        rec.returnPending = true;
        finishTripFirst.push(pid);
      }
    }
    return { returnedNow, finishTripFirst };
  }

  completeFallbackTrip(personId) {
    const rec = this.byPerson.get(personId);
    if (!rec || rec.state !== "fallback_on_trip") return false;
    if (rec.returnPending) {
      rec.state = "assigned";
      rec.returnPending = false;
    } else {
      rec.state = "fallback_idle";
    }
    return true;
  }

  activeWorkersAt(buildingId) {
    const set = this.byBuilding.get(buildingId);
    if (!set) return [];
    const out = [];
    for (const pid of set) {
      const rec = this.byPerson.get(pid);
      if (rec && rec.state === "assigned") out.push(pid);
    }
    return out;
  }

  hasActiveWorker(buildingId) {
    return this.activeWorkersAt(buildingId).length > 0;
  }

  idleFallbackWorkers() {
    const out = [];
    for (const [pid, rec] of this.byPerson.entries()) {
      if (rec.state === "fallback_idle") out.push(pid);
    }
    return out;
  }

  toJSON() {
    const people = {};
    for (const [pid, rec] of this.byPerson.entries()) {
      people[pid] = { ...rec };
    }
    return { schemaVersion: ASSIGNMENT_SCHEMA_VERSION, people };
  }

  static fromJSON(raw) {
    const reg = new AssignmentRegistry();
    if (!raw || typeof raw !== "object" || !raw.people) return reg;
    for (const [pid, rec] of Object.entries(raw.people)) {
      if (!rec || !rec.buildingId) continue;
      let set = reg.byBuilding.get(rec.buildingId);
      if (!set) {
        set = new Set();
        reg.byBuilding.set(rec.buildingId, set);
      }
      set.add(pid);
      reg.byPerson.set(pid, {
        buildingId: rec.buildingId,
        state: rec.state || "assigned",
        returnPending: Boolean(rec.returnPending),
      });
    }
    return reg;
  }
}
