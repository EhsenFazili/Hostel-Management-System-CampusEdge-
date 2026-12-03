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

function signCompactQrData(encodedPayload, secret = process.env.QR_HMAC_SECRET || DEFAULT_QR_SECRET) {
  return crypto.createHmac('sha256', secret).update(`v2.${encodedPayload}`).digest('base64url');
}

function createSignedQr(student, passType, extra = {}, origin = 'http://localhost:5000', secret = process.env.QR_HMAC_SECRET || DEFAULT_QR_SECRET) {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + 5 * 60 * 1000;
  const tokenId = crypto.randomBytes(9).toString('base64url');
  const payload = {
    tokenId, studentId: student.id, rollNo: student.roll_no, email: student.email,
    studentName: student.name, hostelBlock: student.hostel_block || 'Not Allotted', roomNumber: student.room_number || '-',
    passType, issuedAt, expiresAt, gateLocation: extra.gateLocation || 'Main Gate 1', targetHostel: extra.targetHostel || null
  };
  payload.signature = signMovementQrPayload(payload, secret);
  const compact = {
    i: payload.studentId,
    t: payload.passType,
    a: payload.issuedAt,
    e: payload.expiresAt,
    n: payload.tokenId,
    g: payload.gateLocation,
    h: payload.targetHostel
  };
  const encodedPayload = Buffer.from(JSON.stringify(compact)).toString('base64url');
  const base64Data = `v2.${encodedPayload}.${signCompactQrData(encodedPayload, secret)}`;
  const normalizedOrigin = origin.includes('://') ? origin.replace(/\/$/, '') : `http://${origin}`;
  const verificationUrl = `${normalizedOrigin}/verify-pass?data=${encodeURIComponent(base64Data)}`;
  return { payload, qrString: verificationUrl, base64Data, verificationUrl };
}

function decodeMovementQr(data, secret = process.env.QR_HMAC_SECRET || DEFAULT_QR_SECRET) {
  const normalized = decodeURIComponent(data);
  if (normalized.startsWith('v2.')) {
    const [, encodedPayload, signature, ...extra] = normalized.split('.');
    if (!encodedPayload || !signature || extra.length) return { payload: null };
    const compact = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf-8'));
    if (!compact || compact.i == null || !compact.n || !compact.e || !compact.t) return { payload: null };
    const expectedSig = signCompactQrData(encodedPayload, secret);
    const expectedBuffer = Buffer.from(expectedSig, 'base64url');
    const providedBuffer = Buffer.from(signature, 'base64url');
    const isSignatureValid = expectedBuffer.length === providedBuffer.length && crypto.timingSafeEqual(expectedBuffer, providedBuffer);
    const payload = {
      tokenId: compact.n, studentId: compact.i, rollNo: null, email: null,
      studentName: null, hostelBlock: null, roomNumber: null,
      passType: compact.t, issuedAt: compact.a, expiresAt: compact.e,
      gateLocation: compact.g || 'Main Gate 1', targetHostel: compact.h || null,
      signature
    };
    return { payload, isExpired: Date.now() > payload.expiresAt, isSignatureValid };
  }

  const payload = JSON.parse(Buffer.from(normalized, 'base64').toString('utf-8'));
  if (!payload || !payload.signature || !payload.expiresAt) return { payload: null };
  const isExpired = Date.now() > payload.expiresAt;
  const expectedSig = signMovementQrPayload(payload, secret);
  const signatureBuffer = Buffer.from(expectedSig, 'hex');
  const providedBuffer = Buffer.from(payload.signature, 'hex');
  const isSignatureValid = signatureBuffer.length === providedBuffer.length && crypto.timingSafeEqual(signatureBuffer, providedBuffer);
  return { payload, isExpired, isSignatureValid };
}

module.exports = { createSignedQr, decodeMovementQr, signMovementQrPayload, signCompactQrData, DEFAULT_QR_SECRET };
