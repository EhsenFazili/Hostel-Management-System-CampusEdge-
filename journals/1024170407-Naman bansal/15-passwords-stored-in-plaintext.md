# Week 8 — Development Error Journal

## 15. Passwords stored in plaintext in the server source
**Module:** Authentication | **Severity:** High

**Flag (Symptom):** While reviewing the backend, user passwords were visible as readable strings (`student123`, `admin123`) directly in `server.js`. Anyone with repository access, or a leaked log, could read every account's password.

**Root Cause:** The demo accounts were hard-coded in an in-memory user list and compared with a plain `===` check. That was fine for a quick prototype, but it carried straight into a build that now accepts real student sign-ups.

**Fix:** Users now live in the SQLite database. Passwords are hashed with Node's built-in `scrypt` (with a per-user salt) at registration and when demo accounts are seeded, and login verifies against the hash. Tokens are HMAC-signed and checked on every request. Registration also enforces an 8-character minimum and rejects duplicate emails and roll numbers.

**Prevention:** Never store or compare raw passwords, even in demo data. Hash at the single point where an account is created, so seeded and real accounts follow the same path.

---
