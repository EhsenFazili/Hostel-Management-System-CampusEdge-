# Week 17 — Development Error Journal

## 24. Guard camera scanner would not start on the campus network
**Module:** Guard Portal / QR | **Severity:** Medium

**Flag (Symptom):** On the gate's network the guard portal opened but the camera scanner never appeared, and the console reported that the QR scanning library was undefined. It worked fine on home Wi-Fi.

**Root Cause:** The scanning library (`html5-qrcode`) was loaded only from a public CDN. When the campus network blocked or throttled that CDN, the script failed to load and the scan feature broke with no fallback.

**Fix:** The library (version 2.3.8) is now shipped as a local copy with the CDN as a fallback. The portal also keeps image-based QR scanning and manual movement logging, so a guard can still record a student if the camera is unavailable.

**Prevention:** Do not depend on a third-party CDN for a feature the workflow cannot do without. Bundle or self-host critical scripts, and give the operator a manual fallback.

---
