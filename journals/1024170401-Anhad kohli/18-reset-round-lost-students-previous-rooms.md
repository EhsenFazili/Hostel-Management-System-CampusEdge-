# Week 9 — Development Error Journal

## 18. Resetting an allotment round lost students' previous rooms
**Module:** Hostel Allotment | **Severity:** Medium

**Flag (Symptom):** After a warden re-ran and then reset a draft allotment round, students who had held a room before were left with no room at all, and the warden had no way to see where they had been.

**Root Cause:** Running the allotment overwrote each student's current hostel and room with the new result. Nothing recorded the earlier assignment, so clearing the round could only blank the field.

**Fix:** Before a round assigns anything, each student's existing room is saved to an `allotment_previous` table. Running a round only produces a draft that can be re-run safely; publishing is the step that updates students across the app; and Reset Round clears the results and restores the saved previous rooms. Groups also lock once the allotment has been run, so membership cannot change underneath the draft.

**Prevention:** For any destructive batch operation, snapshot the old state first and make "undo" a first-class action. Separate a reversible draft from the irreversible publish.

---
