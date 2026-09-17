# Week 2 — Development Error Journal

## 5. MySQL connection pool exhausted under moderate load
**Module:** Database / Backend | **Severity:** Medium

**Flag (Symptom):** After a few minutes of testing, new API requests started hanging indefinitely with no error, eventually timing out.

**Root Cause:** Several controllers acquired a connection from the `mysql2` pool with `pool.getConnection()` but never released it back on early-return error paths, slowly starving the pool of available connections.

**Fix:** Switched all controllers to `pool.query()` / `pool.execute()` for simple queries (which auto-release), and added `finally { connection.release() }` blocks anywhere a manual connection was still required for transactions.

**Prevention:** Audit every manual `getConnection()` call for a guaranteed release path, including error branches; prefer the pool's auto-releasing query methods unless a multi-statement transaction genuinely needs a held connection.

---
