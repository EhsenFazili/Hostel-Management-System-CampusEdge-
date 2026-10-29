# Week 8 — Development Error Journal

## 16. Expired session left the UI broken with "Unexpected token <"
**Module:** Authentication / API | **Severity:** Medium

**Flag (Symptom):** After a login expired, buttons stopped working and the console showed `Unexpected token '<' ... is not valid JSON`. The user stayed on a half-working page instead of being sent back to login.

**Root Cause:** Two problems stacked. Some failure paths (expired or invalid token, unhandled errors) returned an HTML or plain-text error page, but the frontend always called `response.json()`. And there was no single place that reacted to an authentication failure, so each screen handled it differently or not at all.

**Fix:** Every API response now has the same shape, `{ success, message, ... }`, and a global error handler guarantees errors are returned as JSON. The frontend checks for an authentication failure in one place: it clears the stored token, signs the user out and returns to the login page. Sessions last 7 days.

**Prevention:** Pick one response envelope for the whole API, including errors, and handle 401 in a single client wrapper rather than per screen.

---
