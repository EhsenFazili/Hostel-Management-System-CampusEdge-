# Week 16 — Development Error Journal

## 20. Installed app showed stale balances and old screens after an update
**Module:** PWA / Frontend | **Severity:** Medium

**Flag (Symptom):** On phones with the app installed, the mess wallet balance and gate pass status looked out of date until the app was force-closed, and after a deployment some users kept seeing the previous interface.

**Root Cause:** The first service worker cached responses too broadly. API GET requests could be answered from the cache, so users saw old data, and the cached app shell kept being served after a new release.

**Fix:** The service worker now caches only the application shell and explicitly skips every `/api` request so data always comes from the server. Offline navigation falls back to the cached shell, but data and write actions are online-only and fail with a normal error instead of returning old data.

**Prevention:** Cache static assets, never authenticated data. Give the shell cache a version that changes on each release so installed apps pick up the new build.

---
