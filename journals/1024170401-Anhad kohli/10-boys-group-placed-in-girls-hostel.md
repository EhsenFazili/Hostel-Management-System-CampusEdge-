# Week 5 — Development Error Journal

## 10. Group placed in a hostel of the other gender
**Module:** Room Allotment / Groups | **Severity:** High

**Flag (Symptom):** After a hostel block was re-designated, an admin run listed a girls' group in a boys' hostel. Separately, a lead could invite a student of a different gender into a group.

**Root Cause:** Gender was only validated when a group saved its preferences. By the time the batch ran, the hostel's gender could have changed, and members added later were never re-checked, so the allotment trusted data that had gone stale.

**Fix:** Gender is enforced at every point the data changes and again at the end: signup now requires a gender, adding a member or accepting an invite rejects a mismatch, saving a preference for a hostel of the other gender is refused, and the room-matching query itself filters on `h.gender = group gender`. Groups with no gender are waitlisted with a reason. Covered by `gender.test.js` ("the batch never places a group in the other gender's building", "boys and girls compete only against their own room supply").

**Prevention:** Validate at write time for a good error message, and re-validate inside the final decision query as the last line of defence. Never rely on an earlier check staying true.

---
