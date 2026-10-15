# Week 6 — Development Error Journal

## 13. Two simultaneous allotment runs placed groups in the same room
**Module:** Room Allotment | **Severity:** High

**Flag (Symptom):** When two admins pressed "Run allotment" at nearly the same moment, the same room could be given to two different groups, and re-running changed placements that were already announced.

**Root Cause:** Each run read the list of free rooms, then wrote its placements later. Two overlapping runs both saw the same room as free. Re-runs also considered every group, including ones that already held a room.

**Fix:** The whole run now happens in one SERIALIZABLE transaction that first takes a semester-scoped advisory lock (`pg_advisory_xact_lock`), so a second run waits for the first. Free-room lookup uses `FOR UPDATE` on the room row and excludes rooms that already have an allotment for that semester. Only groups that are active or waitlisted are considered, so a re-run is idempotent: it places new and previously waitlisted groups without moving anyone who already has a room.

**Prevention:** Anything that reads shared state and then writes based on it needs a lock or a serializable transaction around the whole read-decide-write sequence. Make batch jobs safe to run twice.

---
