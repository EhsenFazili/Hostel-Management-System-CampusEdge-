const test = require('node:test');
const assert = require('node:assert/strict');
const { createSignedQr, decodeMovementQr, signMovementQrPayload } = require('./qr');

const secret = 'test-only-qr-hmac-secret';
const student = {
  id: 42,
  roll_no: 'TEST0042',
  email: 'student@example.test',
  name: 'QR Test Student',
  hostel_block: 'Hostel A',
  room_number: '101'
};

test('generated HTTPS QR URL contains a signed payload that verifies', () => {
  const qr = createSignedQr(student, 'ENTRY', {}, 'https://campusedge.example', secret);
  const url = new URL(qr.verificationUrl);
  const encodedPayload = url.searchParams.get('data');

  assert.equal(url.protocol, 'https:');
  assert.equal(url.pathname, '/verify-pass');
  assert.deepEqual(decodeMovementQr(encodedPayload, secret), {
    payload: qr.payload,
    isExpired: false,
    isSignatureValid: true
  });
});

test('tampered student or pass details fail signature verification', () => {
  const qr = createSignedQr(student, 'EXIT', {}, 'http://localhost:5000', secret);
  const changedPayload = { ...qr.payload, roomNumber: '999' };
  const encoded = Buffer.from(JSON.stringify(changedPayload)).toString('base64');

  assert.equal(decodeMovementQr(encoded, secret).isSignatureValid, false);
  const changedStudent = { ...qr.payload, studentName: 'Someone Else' };
  const changedStudentEncoded = Buffer.from(JSON.stringify(changedStudent)).toString('base64');
  assert.equal(decodeMovementQr(changedStudentEncoded, secret).isSignatureValid, false);
});

test('expired payload is rejected by the verifier', () => {
  const qr = createSignedQr(student, 'ENTRY', {}, 'http://localhost:5000', secret);
  const expiredPayload = { ...qr.payload, issuedAt: Date.now() - 600_000, expiresAt: Date.now() - 300_000 };
  expiredPayload.signature = signMovementQrPayload(expiredPayload, secret);

  const encoded = Buffer.from(JSON.stringify(expiredPayload)).toString('base64');
  const result = decodeMovementQr(encoded, secret);
  assert.equal(result.isSignatureValid, true);
  assert.equal(result.isExpired, true);
});
