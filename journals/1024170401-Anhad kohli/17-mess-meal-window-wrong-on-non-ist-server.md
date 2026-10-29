# Week 7 — Development Error Journal

## 17. Mess scan rejected at dinner time when the server ran in another timezone
**Module:** Mess / QR Entry | **Severity:** Medium

**Flag (Symptom):** During a test run on a machine set to a different timezone, a dinner scan at 8:00 PM was rejected with "No meal is being served right now", while a scan at an off-hour was accepted.

**Root Cause:** The meal window check read the hour from the server's local clock. The windows are defined in Indian Standard Time (breakfast 7 to 9 AM, lunch 12 to 3 PM, dinner 7 to 9 PM), so the effective windows shifted by the server's UTC offset whenever it ran outside IST.

**Fix:** The server now computes the current time as UTC plus 5 hours 30 minutes and checks the windows against that, so the result no longer depends on where the server runs. The same rules apply on every scan: outside a window is rejected, a repeat scan for the same meal on the same day is rejected, and a forged QR is rejected. To test other times on Linux, run the server under `faketime` instead of editing the code.

**Prevention:** Store business-rule times in one explicit timezone and convert once at the boundary. Test the edges (start inclusive, end exclusive) with a faked clock rather than waiting for mealtimes.

---
