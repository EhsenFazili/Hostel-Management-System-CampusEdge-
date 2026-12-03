# Week 17 — Development Error Journal

## 23. New demo records did not appear on the live database after redeploy
**Module:** Database / Seed Data | **Severity:** Low

**Flag (Symptom):** After the seed code was extended (more ratings and sample records), the deployed site still showed the old, smaller data set, while a fresh local database showed everything.

**Root Cause:** The seed routine only runs when the users collection is empty and returns immediately if any user exists. The live database already had users, so the new seed definitions were never applied. Editing the seed code does not backfill an existing database.

**Fix:** For the demo environment we cleared the database with the project's reset script so it reseeded from empty, and documented that seeding is a one-time start-up step. Seeded accounts and rooms are described as demonstration data, not real records.

**Prevention:** Treat seed data as versioned. When it must evolve, use idempotent upserts or a migration step instead of an "only if empty" check, and test redeploys against a populated database, not just a new one.

---
