# Week 3 — Development Error Journal

## 7. HMAC signature verification fails intermittently
**Module:** Gate Pass (QR/HMAC) | **Severity:** High

**Flag (Symptom):** Some gate passes failed verification on the mobile scan page even though they were just issued.

**Root Cause:** Timestamp in the signed payload used local server time instead of UTC, so dev and prod servers computed different signatures.

**Fix:** Standardized all timestamp generation to `Date.now()` in UTC on both issuance and verification endpoints.

**Prevention:** Always use UTC for anything cryptographically signed or time-compared across services.

---

## 8. QR pass expiry off-by-one
**Module:** Gate Pass | **Severity:** Medium

**Flag (Symptom):** The countdown UI showed the pass as valid for a few seconds after the backend had already expired it.

**Root Cause:** Client-side countdown used `Date.now()` on the browser clock while the backend checked expiry against its own server clock — small clock drift caused the mismatch.

**Fix:** Server now returns the authoritative expiry timestamp with the pass, and the frontend counts down from that instead of computing it locally.

**Prevention:** Never trust client clocks for expiry-sensitive UI; always sync from server-issued timestamps.
