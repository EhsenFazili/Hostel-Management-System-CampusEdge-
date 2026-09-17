# Week 3 — Development Error Journal

## 8. Curfew enforcement triggered at the wrong local time
**Module:** Gate Pass / Security | **Severity:** Medium

**Flag (Symptom):** Students scanning gate passes at 8:15 PM local time were being flagged as curfew violations, while scans genuinely after 8:30 PM sometimes passed.

**Root Cause:** The backend compared the scan timestamp against the `CURFEW_TIME` constant using the server's UTC clock, without converting to the hostel's local timezone, so the effective curfew cutoff silently drifted by the UTC offset.

**Fix:** Normalized all curfew comparisons to the campus's configured local timezone using a single date-time utility, and added a unit test that asserts curfew boundaries at 8:29 PM and 8:31 PM local time in that zone.

**Prevention:** Never compare a business-rule time boundary (like a curfew) against a raw server timestamp without explicitly normalizing timezones first; centralize timezone-aware comparisons in one utility so every caller behaves consistently.

---
