# Week 1 — Development Error Journal

## 7. `/api` calls returned HTML instead of JSON in local dev
**Module:** Frontend / Build Config | **Severity:** Low

**Flag (Symptom):** Fetch calls to `/api/rooms` succeeded with a 200 status but `response.json()` threw `Unexpected token '<'`, and the network tab showed the Vite index page being returned.

**Root Cause:** `vite.config.ts`'s dev-server proxy defaulted to `http://localhost:4000` via `VITE_API_TARGET`, but the backend was actually running on port `5000`; with no matching proxy target, Vite fell back to serving its own `index.html` for the unmatched `/api` route.

**Fix:** Set `VITE_API_TARGET=http://localhost:5000` in a local `.env` file for the frontend and documented the expected backend port in the README.

**Prevention:** Keep the dev-server proxy target and the backend's actual listening port in one documented source of truth (README + `.env.example`), and log the resolved proxy target on Vite startup so mismatches are caught immediately rather than surfacing as a confusing JSON parse error.

---
