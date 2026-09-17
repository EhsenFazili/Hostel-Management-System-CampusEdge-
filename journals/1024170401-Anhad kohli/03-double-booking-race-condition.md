# Week 3 — Development Error Journal

## 3. Double-booking during concurrent room allocation
**Module:** Room Allotment | **Severity:** High

**Flag (Symptom):** Load-testing with simulated concurrent submissions occasionally allotted the same room to two different student groups.

**Root Cause:** The allocation controller read a room's availability, then wrote the allotment in a separate query with no lock in between — two concurrent requests could both read "available" before either write landed.

**Fix:** Wrapped the read and write in a single transaction using `SELECT ... FOR UPDATE` on the room row, so the second concurrent request blocks until the first transaction commits or rolls back.

**Prevention:** Never split a check-then-act sequence on a shared resource across separate queries; hold a row lock (or use an atomic conditional update) for the entire check-and-write window whenever concurrent writers are possible.

---
