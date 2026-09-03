# Week 2 — Development Error Journal

## 5. Jest/Supertest tests pass locally, fail in CI
**Module:** Testing | **Severity:** Medium

**Flag (Symptom):** Auth middleware tests were flaky in CI despite passing consistently on local machines.

**Root Cause:** Tests shared a single test database connection without resetting state between test cases, causing leakage.

**Fix:** Added a `beforeEach` hook to reset/truncate relevant tables and reused a fresh transaction per test.

**Prevention:** Isolate test state per test case, especially in CI where run order and timing can differ from local runs.

---

## 6. Protected route flicker on page refresh
**Module:** Frontend (React) | **Severity:** Low

**Flag (Symptom):** On refreshing an authenticated page, the login screen flashed briefly before redirecting back to the correct page.

**Root Cause:** React Router rendered the route guard before the JWT stored in localStorage had finished being checked/validated.

**Fix:** Added a loading state that blocks route rendering until the auth check resolves.

**Prevention:** Route guards dependent on async auth checks need an explicit loading state, not just a boolean check.
