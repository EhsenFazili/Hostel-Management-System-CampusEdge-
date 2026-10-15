# Week 5 — Development Error Journal

## 11. Allotment outcome visible to students before results were published
**Module:** Results / Privacy | **Severity:** High

**Flag (Symptom):** A student could work out whether their group had been allotted, waitlisted or frozen before the admin published results, by reading their own group's status. Other endpoints exposed the full roster and CGPA ranking.

**Root Cause:** Allotment writes its outcome straight onto the group and allotment rows, and the read endpoints returned those rows as-is. Nothing tied what a student could see to the published state of the semester.

**Fix:** Student-facing reads are gated on the semester's publish setting (`semester_settings`, handled in `results.service.js`): before publication a student sees only their own group with no outcome, and a frozen group does not reveal why. The roster, ranking and full allotment list reject anonymous callers and students, and the student directory hides CGPA from students but not from staff. Only an admin can publish or unpublish. These are the cases in `privacy.test.js`.

**Prevention:** Decide up front who may see each field and when, then filter in the service layer rather than in the UI. Test the "before publish" state explicitly, because it is the state nobody looks at during a demo.

---
