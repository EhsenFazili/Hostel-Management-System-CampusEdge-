# Week 5 — Development Error Journal

## 12. One invite link let several students join a full group
**Module:** Groups / Invites | **Severity:** Medium

**Flag (Symptom):** A single shared invite link was accepted by more than one student, and a group that already had pending invites could be pushed past its maximum size of four.

**Root Cause:** The first version added a member directly and never recorded that an invite had been consumed. Pending invites were also not counted when checking the size limit, so the check only saw current members.

**Fix:** Invites are now tokens with an expiry. Accepting one inserts the membership and stamps `accepted_at` in the same transaction, so a token works exactly once. An invite can be bound to an email, revoked by the lead, and refused for a student who is already in a group that semester, has no gender set, or is of a different gender. Unexpired, unaccepted invites count against the group size. Only the lead can create invites, and an allotted group is locked. See the cases in `invites.test.js`.

**Prevention:** Treat any link that grants membership as a single-use credential with an expiry, and count reservations (pending invites) the same as the thing they reserve.

---
