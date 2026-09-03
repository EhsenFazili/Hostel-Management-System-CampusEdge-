# Week 1 — Development Error Journal

## 3. Deadlock on allocation despite row locking
**Module:** Allocation Algorithm | **Severity:** High

**Flag (Symptom):** Two concurrent allocation transactions caused a Postgres deadlock error under load testing.

**Root Cause:** `SELECT ... FOR UPDATE` locked rows in inconsistent order across transactions (Student A locks Room X then Y; Student B locks Y then X).

**Fix:** Enforced a consistent lock ordering (always lock by ascending room ID) before acquiring row locks.

**Prevention:** Any multi-row locking logic needs a deterministic lock order to avoid circular waits.

---

## 4. Foreign key violation on Applications table
**Module:** Database | **Severity:** Medium

**Flag (Symptom):** Allocation inserts failed with a foreign key constraint error referencing the Rooms table.

**Root Cause:** Seed/test data inserted Applications before the corresponding Rooms rows existed.

**Fix:** Reordered seed scripts to insert Rooms before Applications, and added a check to fail fast with a clear error if a referenced room doesn't exist.

**Prevention:** Seed scripts should respect foreign key dependency order, or use deferred constraint checks in a transaction.
