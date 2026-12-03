# Week 15 — Development Error Journal

## 19. First API request after idle failed on the deployed site
**Module:** Backend / Deployment | **Severity:** High

**Flag (Symptom):** After the site had been idle for a while, the first login or dashboard load on Vercel failed with a 500 error, and the browser console showed a database timeout. Reloading a few seconds later worked.

**Root Cause:** The API runs as a serverless function that starts cold. The request was routed and a Mongoose query was issued before the database connection had finished initializing, so the query waited and then timed out. Locally the server stays running, so the problem never appeared in development.

**Fix:** Added a database initialization gate in front of every `/api` route. A request now waits for initialization to complete (including the seed check) before it reaches any handler, and fails with a clear JSON error if the database is unreachable.

**Prevention:** In serverless hosting, never assume start-up work has finished when the first request arrives. Make readiness an explicit step in the request path, and test the first request after a long idle period, not only a warm server.

---
