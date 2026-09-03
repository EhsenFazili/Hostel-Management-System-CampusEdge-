# Week 0 — Development Error Journal

## 1. JWT expired loop on protected routes
**Module:** Authentication | **Severity:** Medium

**Flag (Symptom):** Users got logged out mid-session unexpectedly; console showed `jwt expired` on protected API calls.

**Root Cause:** Access token expiry wasn't caught on the frontend — a 401 response wasn't triggering a silent refresh-token retry.

**Fix:** Added an axios/fetch interceptor: on 401, attempt token refresh once, then retry the original request before forcing logout.

**Prevention:** Always pair short-lived access tokens with an automatic refresh flow at the HTTP client layer, not just the middleware.

---

## 2. CORS blocked on login endpoint
**Module:** Authentication / API | **Severity:** Low

**Flag (Symptom):** Login requests from the React dev server failed with a CORS error in the browser console.

**Root Cause:** `Access-Control-Allow-Credentials` wasn't set on the Express server, so cookies carrying the JWT were rejected cross-origin.

**Fix:** Configured `cors({ origin: <frontend-url>, credentials: true })` and set `withCredentials: true` on the frontend client.

**Prevention:** Confirm CORS + credentials config early whenever auth tokens are sent via cookies rather than headers.
