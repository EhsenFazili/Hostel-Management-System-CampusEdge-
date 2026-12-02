const crypto = require('crypto');

const DEFAULT_QR_SECRET = 'campusedge_qr_hmac_secret_8832';

function signMovementQrPayload(payload, secret = process.env.QR_HMAC_SECRET || DEFAULT_QR_SECRET) {
  const signedFields = {
    tokenId: payload.tokenId,
    studentId: payload.studentId,
    rollNo: payload.rollNo,
    email: payload.email,
    studentName: payload.studentName,
    hostelBlock: payload.hostelBlock,
    roomNumber: payload.roomNumber,
    passType: payload.passType,
    issuedAt: payload.issuedAt,
    expiresAt: payload.expiresAt,
    gateLocation: payload.gateLocation,
    targetHostel: payload.targetHostel
  };
  return crypto.createHmac('sha256', secret).update(JSON.stringify(signedFields)).digest('hex');
}

function createSignedQr(student, passType, extra = {}, origin = 'http://localhost:5000', secret = process.env.QR_HMAC_SECRET || DEFAULT_QR_SECRET) {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + 5 * 60 * 1000;
  const tokenId = `qr-${passType.toLowerCase()}-${student.id}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const payload = {
    tokenId, studentId: student.id, rollNo: student.roll_no, email: student.email,
    studentName: student.name, hostelBlock: student.hostel_block || 'Not Allotted', roomNumber: student.room_number || '-',
    passType, issuedAt, expiresAt, gateLocation: extra.gateLocation || 'Main Gate 1', targetHostel: extra.targetHostel || null
  };
  payload.signature = signMovementQrPayload(payload, secret);
  const base64Data = Buffer.from(JSON.stringify(payload)).toString('base64');
  const normalizedOrigin = origin.includes('://') ? origin.replace(/\/$/, '') : `http://${origin}`;
  const verificationUrl = `${normalizedOrigin}/verify-pass?data=${encodeURIComponent(base64Data)}`;
  return { payload, qrString: verificationUrl, base64Data, verificationUrl };
}

function decodeMovementQr(data, secret = process.env.QR_HMAC_SECRET || DEFAULT_QR_SECRET) {
  const payload = JSON.parse(Buffer.from(decodeURIComponent(data), 'base64').toString('utf-8'));
  if (!payload || !payload.signature || !payload.expiresAt) return { payload: null };
  const isExpired = Date.now() > payload.expiresAt;
  const expectedSig = signMovementQrPayload(payload, secret);
  const signatureBuffer = Buffer.from(expectedSig, 'hex');
  const providedBuffer = Buffer.from(payload.signature, 'hex');
  const isSignatureValid = signatureBuffer.length === providedBuffer.length && crypto.timingSafeEqual(signatureBuffer, providedBuffer);
  return { payload, isExpired, isSignatureValid };
}

module.exports = { createSignedQr, decodeMovementQr, signMovementQrPayload, DEFAULT_QR_SECRET };
