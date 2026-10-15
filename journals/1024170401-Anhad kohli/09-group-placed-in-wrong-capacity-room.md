# Week 5 — Development Error Journal

## 9. Group placed in a room that does not match its size
**Module:** Room Allotment | **Severity:** High

**Flag (Symptom):** A pair of students was allotted a 4-seater room, leaving two beds stranded, while a group of four that had ranked a 2-seater type was "successfully" placed in it.

**Root Cause:** The first allotment engine (`allotmentEngine.js`) picked the first active room with zero occupancy that matched the preferred room *type*, then simply set occupancy to the group's member count. It never compared the room's `capacity` with the number of members, so type and size could disagree.

**Fix:** The allotment service (`allotment.service.js`) now only offers a room whose `room_types.capacity` equals the group's actual member count, in the group's own hostel, and ranks groups by average CGPA with ties broken by creation time and id. Tests cover it: "a group smaller than four is matched to a room its own size" and "a group is never put in a room of the wrong capacity".

**Prevention:** When a rule depends on a quantity (group size), match on the quantity itself, not on a label (room type) that merely implies it. Write the test for the mismatch case before the happy path.

---
