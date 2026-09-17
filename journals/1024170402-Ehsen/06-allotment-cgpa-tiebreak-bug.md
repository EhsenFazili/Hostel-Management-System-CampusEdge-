# Week 3 — Development Error Journal

## 6. Allotment engine silently dropped groups with identical average CGPA
**Module:** Room Allotment | **Severity:** Medium

**Flag (Symptom):** In test data with two groups sharing the exact same average CGPA, only one group ever appeared in the allotment results — the other vanished with no error or waitlist entry.

**Root Cause:** The matching heuristic sorted groups by average CGPA and used the CGPA value itself as a unique key when building the results map, so the second group with an identical score overwrote the first in memory.

**Fix:** Changed the results structure from a CGPA-keyed map to an array of `{ groupId, avgCgpa }` records, and added an explicit secondary sort key (submission timestamp) to deterministically break ties.

**Prevention:** Never use a naturally-occurring data value (like a computed average) as a uniqueness key — only use guaranteed-unique identifiers (IDs) for indexing, and always define an explicit tie-breaking rule wherever a ranking/sort feeds into an allocation decision.

---
