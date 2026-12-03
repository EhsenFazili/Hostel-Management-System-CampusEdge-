# Week 17 — Development Error Journal

## 22. Deployment started in production using development fallback secrets
**Module:** Configuration / Security | **Severity:** High

**Flag (Symptom):** During a deployment review, the server started successfully on the live environment even though the signing secret and demo account passwords had not been set. It silently used the built-in development defaults.

**Root Cause:** The code falls back to hard-coded secrets and passwords so the project runs with zero setup on a laptop. Nothing distinguished production from local use, so a missing environment variable produced a working but insecure server where anyone who read the source could forge a token.

**Fix:** Added production configuration validation. In production the server now refuses to start unless the database URI and secrets are provided, and the demo account passwords must be at least 16 characters. The fallbacks remain only for local development.

**Prevention:** Fail fast on missing configuration in production instead of defaulting. Keep convenience defaults out of the production path, and review environment variables as part of every deployment checklist.

---
