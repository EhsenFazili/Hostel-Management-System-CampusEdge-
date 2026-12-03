# Week 16 — Development Error Journal

## 21. Student charged twice when the mess QR was scanned twice quickly
**Module:** Mess Wallet | **Severity:** High

**Flag (Symptom):** A student who tapped scan twice, or whose phone retried on a slow connection, was recorded twice for the same meal and lost two meals' worth of points.

**Root Cause:** The scan handler read the balance, looked for an existing meal record and then wrote the transaction and the new balance as separate steps. Two near-simultaneous requests both passed the checks before either had written anything.

**Fix:** Three layers now protect the wallet. A unique database index allows only one transaction per student, date and meal. The wallet is debited with a single atomic conditional decrement that only succeeds if the balance is sufficient. If the debit fails after the transaction record was created, that record is deleted so no half-finished entry remains.

**Prevention:** For any check-then-update on money or points, let the database enforce the rule (unique index, conditional atomic update) instead of relying on a read in application code. Plan the undo path for multi-step writes.

---
