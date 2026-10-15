# Week 6 — Development Error Journal

## 14. Scanned QR opened "localhost" on the phone and failed
**Module:** Gate Pass / QR | **Severity:** Medium

**Flag (Symptom):** The QR rendered fine on the laptop, but scanning it with a second phone over a tunnel showed a connection error. Verification only worked on the machine running the server.

**Root Cause:** The backend built the verification URL with a hard-coded `http://localhost:5000`. On a phone, `localhost` is the phone itself, so the request never reached the server. A related symptom was the first QR being a styled placeholder box rather than a real scannable code.

**Fix:** The student page now sends `window.location.origin` as `public_origin`, and the server builds the link from `public_origin`, then `PUBLIC_BASE_URL`, then localhost as a last resort. The signature is unchanged, so the pass is still tamper-proof. The QR itself is now a real `qrcode.react` SVG at high error correction. The API client also uses a relative `/api` base through the Vite proxy and sends the `ngrok-skip-browser-warning` header so the tunnel's interstitial page does not break fetch calls.

**Prevention:** Never bake a host into a link that another device will open. Derive it from the origin the user is actually on, and test scanning from a real second device early.

---
