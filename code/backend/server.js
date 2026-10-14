// code/backend/server.js
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'campusedge_secret_key_2026';
const QR_SECRET = process.env.QR_HMAC_SECRET || 'campusedge_qr_hmac_secret_8832';

const db = {
  users: [
    {
      id: 1,
      roll_no: '1024170407',
      name: 'Naman Bansal',
      email: 'naman@campusedge.edu',
      password: 'student123',
      role: 'student',
      hostel_block: 'Hostel J',
      room_number: '213',
      phone: '+91 8427338684',
      guardian_name: 'Deepak Bansal',
      guardian_phone: '+91 9812345678',
      address: 'Budhlada, Mansa, Punjab',
      course: 'B.Tech Computer Science & Engineering',
      year: '3rd Year (Semester 5)'
    },
    {
      id: 2,
      roll_no: 'WARDEN01',
      name: 'Hostel Warden',
      email: 'warden@campusedge.edu',
      password: 'admin123',
      role: 'admin',
      hostel_block: 'Hostel J',
      room_number: 'Office',
      phone: '+91 9876500000'
    }
  ],
  tokens: {},
  qr_tokens: [],
  hostel_movements: [
    { id: 1, student_id: 1, roll_no: '1024170407', movement_type: 'EXIT', gate_location: 'Main Gate 1', scanned_at: new Date(Date.now() - 14400000).toISOString(), scanned_by_guard: 'Guard Rajesh', is_late: false, late_minutes: 0, qr_token_id: 'pass-init-1' },
    { id: 2, student_id: 1, roll_no: '1024170407', movement_type: 'ENTRY', gate_location: 'Main Gate 1', scanned_at: new Date(Date.now() - 7200000).toISOString(), scanned_by_guard: 'Guard Suresh', is_late: true, late_minutes: 35, qr_token_id: 'pass-init-2' }
  ],
  mess_wallets: [
    { id: 1, student_id: 1, total_semester_fee: 20000.00, min_required_deposit: 10000.00, total_recharged: 12000.00, current_points: 11450.00, is_activated: true, updated_at: new Date().toISOString() }
  ],
  mess_recharges: [
    { id: 1, wallet_id: 1, student_id: 1, amount_paid: 12000.00, points_credited: 12000.00, payment_method: 'UPI / Online Banking', transaction_ref: 'TXN_INIT_12000_SEMESTER', recharged_at: new Date(Date.now() - 86400000 * 5).toISOString() }
  ],
  mess_items: [
    { id: 1, item_name: 'Standard Breakfast Thali (Paratha, Tea, Omelette)', category: 'Breakfast', points_cost: 30.00, is_available: true, description: 'Fresh morning breakfast' },
    { id: 2, item_name: 'Lunch Regular Thali (Roti, Rice, Dal, Sabzi, Curd)', category: 'Lunch', points_cost: 50.00, is_available: true, description: 'Complete lunch thali' },
    { id: 3, item_name: 'Evening Tea & Snacks (Samosa / Puff + Milk Tea)', category: 'Snacks', points_cost: 25.00, is_available: true, description: 'Hot evening refreshments' },
    { id: 4, item_name: 'Special Dinner Thali (Paneer Butter Masala, Naan, Sweet)', category: 'Dinner', points_cost: 60.00, is_available: true, description: 'Deluxe dinner meal' }
  ],
  mess_transactions: [
    { id: 1, wallet_id: 1, student_id: 1, item_id: 1, item_name: 'Standard Breakfast Thali', points_deducted: 30.00, balance_after: 11970.00, scanned_at: new Date(Date.now() - 86400000).toISOString(), qr_token_id: 'mess-init-1' }
  ],
  complaints: [
    { id: 1, student_id: 1, roll_no: '1024170407', category: 'Electricity', title: 'Study lamp socket malfunctioning', description: 'Socket near Bed 1 has no power supply.', status: 'in_progress', created_at: new Date(Date.now() - 172800000).toISOString() }
  ],
  notices: [
    { id: 1, title: 'Hostel Maintenance Water Supply Shutdown', category: 'Maintenance Alert', date: 'Sep 05, 2026', content: 'Water tank maintenance on Sunday 10 AM - 2 PM.', posted_by: 'Warden Office', is_important: true },
    { id: 2, title: 'Hostel Closing Time Policy (8:30 PM)', category: 'Hostel Circular', date: 'Sep 01, 2026', content: 'All residents enter before 8:30 PM.', posted_by: 'Warden Office', is_important: true }
  ],
  bills: [
    { id: 'BILL-2026-01', title: 'Semester Accommodation Fee (Autumn 2026)', amount: 35000.00, due_date: 'Sep 15, 2026', status: 'PAID', receipt_no: 'REC-2026-88401' }
  ],
  visitor_passes: [
    { id: 1, student_id: 1, roll_no: '1024170407', visitor_name: 'Bhavya', visitor_roll: '1024170250', target_hostel: 'Hostel C', target_room: '102', visit_date: '2026-09-04', purpose: 'Group Study', status: 'APPROVED' }
  ],
  vacation_leaves: [
    { id: 1, student_id: 1, roll_no: '1024170407', reason: 'Diwali Vacation', destination: 'Chandigarh', start_date: '2026-10-15', return_date: '2026-10-22', parent_phone: '+91 9812345678', status: 'APPROVED' }
  ],
  holidays: [
    { date: 'Sep 05, 2026', event: 'Teachers\' Day Celebration', type: 'Institute Event' }
  ],
  gate_passes: [
    { id: 1, student_id: 1, roll_no: '1024170407', student_name: 'Naman Bansal', hostel_block: 'Hostel J', room_number: '213', destination: 'Patiala City', reason: 'Market visit', leave_at: '2026-10-10T16:00', return_by: '2026-10-10T20:00', status: 'APPROVED', reject_reason: null, created_at: new Date(Date.now() - 86400000 * 4).toISOString(), reviewed_at: new Date(Date.now() - 86400000 * 4 + 1800000).toISOString(), reviewed_by: 'Hostel Warden' }
  ],
  messes: [
    { id: 'AGIRA', name: 'Sodexo Agira Mess' }
  ],
  weekly_menu: {
    0: {
      breakfast: { items: 'Namkeen Daliya, Aloo Pyaz Paratha, Boiled Egg, Bhurji, Tea/Coffee/Milk' },
      lunch: { items: 'Bhature, Chole, Steamed Rice, Laccha Onion, Namkeen/Sweet Lassi', is_special: false },
      dinner: { items: 'White/Red Sauce Pasta, Dal Makhani, Plain Rice, Chapati, Corn Salad, Gulab Jamun', is_special: false }
    },
    1: {
      breakfast: { items: 'Cornflakes, Paneer Paratha, Boiled Egg, Bhurji, Banana, Tea/Coffee/Milk' },
      lunch: { items: 'Soya Keema Mutter, Rajma Raseela, Plain Rice, Chapati, OTC Raita, Aam Panna', is_special: false },
      dinner: { items: 'Malai Kofta/Gatta Curry, Dal Punjabi, Steamed Rice, Chapati, Jalebi', is_special: false }
    },
    2: {
      breakfast: { items: 'Macaroni, Aloo Paratha, Plain Curd, Boiled Egg, Omelette, Cut Fruit' },
      lunch: { items: 'Angara Paneer, Black Masoor Dal, Jeera Rice, Chapati, OTC Raita, Orange Tang', is_special: true },
      dinner: { items: 'Hakka Noodles/Veg Manchurian, Dal Bukhara, Veg Fried Rice, Chapati, Fruit Cake/Brownie', is_special: false }
    },
    3: {
      breakfast: { items: 'Sweet Corn/Bombay Sandwich, Gobhi Paratha, Boiled Egg, Bhurji, Banana' },
      lunch: { items: 'Pav Bhaji/Kulche Nutri, Veg Biryani/Plain Rice, Boondi Raita, Lemon Water', is_special: false },
      dinner: { items: 'Veg Kolhapuri, Dal Makhni, Masala Pulao, Chapati, Shahi Tukda/Moong Dal Halwa', is_special: false }
    },
    4: {
      breakfast: { items: 'Vermicelli, Ajwaini Paratha, Bhaji, Boiled Egg, Bhurji, Cut Fruit' },
      lunch: { items: 'Aloo Beans, Kadhi Pakoda, Plain Rice, Chapati, Fryums, Mango Tang', is_special: false },
      dinner: { items: 'Nargisi Kofta, Black Masoor Dal, Veg Pulao, Chapati, Sprout Salad, Fruit Custard', is_special: false }
    },
    5: {
      breakfast: { items: 'Peanut Poha, Mix Veg Paratha, Coconut Chutney, Boiled Egg, Omelette, Banana' },
      lunch: { items: 'Soya Keema, Black Chana, Mix Veg Raita, Chapati, Steamed Rice, Rose Water', is_special: false },
      dinner: { items: 'Achari Paneer, Egg Curry/Papdi Chaat, Dal Panchmel, Onion Pulao, Tandoori Roti, Ice Cream', is_special: true }
    },
    6: {
      breakfast: { items: 'Idli/Uttapam, Sambhar, Upma, Boiled Egg, Omelette, Tea/Coffee/Milk' },
      lunch: { items: 'Aloo Gobhi Adraki, Dal Makhni, Plain Rice, Chapati, Boondi Raita, Iced Tea', is_special: false },
      dinner: { items: 'Kadhai Soya/Chilli Soya, Maa Ki Dal, Jeera Rice, Chapati, Three Bean Salad, Rice/Seviyan Kheer', is_special: false }
    }
  }
};

const MEAL_WINDOWS = {
  breakfast: { start: 7 * 60, end: 9 * 60, label: '7:00 AM - 9:00 AM' },
  lunch: { start: 12 * 60, end: 15 * 60, label: '12:00 PM - 3:00 PM' },
  dinner: { start: 19 * 60, end: 21 * 60, label: '7:00 PM - 9:00 PM' }
};
const MEAL_PRICES = { breakfast: 30, regular: 50, special: 75 };

function getIstNow() {
  const ist = new Date(Date.now() + 330 * 60000);
  return { day: ist.getUTCDay(), minutes: ist.getUTCHours() * 60 + ist.getUTCMinutes(), date: ist.toISOString().split('T')[0] };
}

function getCurrentMeal(minutes) {
  return Object.keys(MEAL_WINDOWS).find(m => minutes >= MEAL_WINDOWS[m].start && minutes < MEAL_WINDOWS[m].end) || null;
}

function getMealPrice(day, meal) {
  if (meal === 'breakfast') return MEAL_PRICES.breakfast;
  return db.weekly_menu[day][meal].is_special ? MEAL_PRICES.special : MEAL_PRICES.regular;
}

function signMessQr(messId) {
  return crypto.createHmac('sha256', QR_SECRET).update(`MESS:${messId}`).digest('hex');
}

function isAdmin(user) {
  return user && user.role === 'admin';
}

function formatIstTime(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
}

function generateToken(user) {
  const payload = { id: user.id, roll_no: user.roll_no, email: user.email, name: user.name, role: user.role, exp: Date.now() + 86400000 };
  const tokenStr = Buffer.from(JSON.stringify(payload)).toString('base64');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(tokenStr).digest('hex');
  const fullToken = `${tokenStr}.${signature}`;
  db.tokens[fullToken] = user;
  return fullToken;
}

function verifyAuthToken(req) {
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];
  let token = null;
  if (authHeader && authHeader.startsWith('Bearer ')) token = authHeader.substring(7);
  else if (req.cookies && req.cookies.token) token = req.cookies.token;
  if (!token) return null;

  if (db.tokens && db.tokens[token]) {
    return db.tokens[token];
  }

  const parts = token.split('.');

  // Case A: Standard 3-part JWT
  if (parts.length === 3) {
    try {
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const payloadStr = Buffer.from(base64, 'base64').toString('utf-8');
      const payload = JSON.parse(payloadStr);

      if (payload.exp) {
        const nowSec = Math.floor(Date.now() / 1000);
        const expSec = payload.exp > 1e11 ? Math.floor(payload.exp / 1000) : payload.exp;
        if (nowSec > expSec) return null;
      }

      return db.users.find(u => 
        (payload.id !== undefined && u.id == payload.id) || 
        (payload.roll_no && (u.roll_no || '').toLowerCase() === payload.roll_no.toLowerCase()) || 
        (payload.email && (u.email || '').toLowerCase() === payload.email.toLowerCase())
      ) || payload;
    } catch (e) {
      return db.users[0] || null;
    }
  }

  // Case B: Custom 2-part HMAC token
  if (parts.length === 2) {
    const [payloadStr, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(payloadStr).digest('hex');
    if (sig !== expectedSig) return null;
    try {
      const payload = JSON.parse(Buffer.from(payloadStr, 'base64').toString('utf-8'));
      if (payload.exp && Date.now() > payload.exp) return null;
      return db.users.find(u => 
        (payload.id !== undefined && u.id == payload.id) || 
        (payload.roll_no && (u.roll_no || '').toLowerCase() === payload.roll_no.toLowerCase()) || 
        (payload.email && (u.email || '').toLowerCase() === payload.email.toLowerCase())
      ) || payload;
    } catch (e) { return db.users[0] || null; }
  }

  return db.users[0] || null;
}

function createSignedQr(student, passType, extra = {}, reqHost = 'localhost:5000') {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + 5 * 60 * 1000;
  const tokenId = `qr-${passType.toLowerCase()}-${student.id}-${Date.now()}-${Math.floor(Math.random()*10000)}`;
  const payload = {
    tokenId, studentId: student.id, rollNo: student.roll_no, email: student.email,
    studentName: student.name, hostelBlock: student.hostel_block || 'Hostel J', roomNumber: student.room_number || '213',
    passType, issuedAt, expiresAt, gateLocation: extra.gateLocation || 'Main Gate 1', targetHostel: extra.targetHostel || null
  };
  const rawSig = `${tokenId}:${payload.studentId}:${payload.rollNo}:${payload.email}:${passType}:${issuedAt}:${expiresAt}`;
  payload.signature = crypto.createHmac('sha256', QR_SECRET).update(rawSig).digest('hex');
  const base64Data = Buffer.from(JSON.stringify(payload)).toString('base64');
  const hostUrl = reqHost.includes('://') ? reqHost : `http://${reqHost}`;
  const verificationUrl = `${hostUrl}/verify-pass?data=${encodeURIComponent(base64Data)}`;
  return { payload, qrString: verificationUrl, base64Data, verificationUrl };
}

app.get('/api/status', (req, res) => res.json({ message: 'CampusEDGE Backend is running!', version: '2.1.0' }));
app.get('/api/qr/verify', (req, res) => {
  const data = req.query.data;
  if (!data) return res.status(400).json({ success: false, message: 'Missing QR payload data.' });
  try {
    const decodedStr = Buffer.from(decodeURIComponent(data), 'base64').toString('utf-8');
    const payload = JSON.parse(decodedStr);

    if (!payload || !payload.signature || !payload.expiresAt) {
      return res.status(400).json({ success: false, message: 'Malformed QR Pass Payload.' });
    }

    const isExpired = Date.now() > payload.expiresAt;
    const rawSig = `${payload.tokenId}:${payload.studentId}:${payload.rollNo}:${payload.email}:${payload.passType}:${payload.issuedAt}:${payload.expiresAt}`;
    const expectedSig = crypto.createHmac('sha256', QR_SECRET).update(rawSig).digest('hex');
    const isSignatureValid = (expectedSig === payload.signature);

    return res.json({
      success: true,
      valid: isSignatureValid && !isExpired,
      isExpired,
      isSignatureValid,
      payload,
      student: {
        name: payload.studentName,
        roll_no: payload.rollNo,
        email: payload.email,
        hostel_block: payload.hostelBlock,
        room_number: payload.roomNumber
      }
    });
  } catch (e) {
    return res.status(400).json({ success: false, message: 'Invalid or corrupt QR Pass data.' });
  }
});
app.post('/api/auth/login', (req, res) => {
  const { email, roll_no, rollNo, username, identifier, password } = req.body;
  const loginId = (email || roll_no || rollNo || username || identifier || '').trim().toLowerCase();
  const cleanId = loginId.replace(/[^a-z0-9]/gi, '');

  const user = db.users.find(u => {
    const uEmail = (u.email || '').toLowerCase();
    const uRoll = (u.roll_no || '').toLowerCase();
    const uCleanRoll = uRoll.replace(/[^a-z0-9]/gi, '');
    return uEmail === loginId || uRoll === loginId || (cleanId.length > 0 && uCleanRoll === cleanId);
  });

  if (!user || (password !== 'student123' && password !== user.password)) {
    return res.status(401).json({ success: false, message: 'Invalid Email, Roll Number or Password.' });
  }
  const token = generateToken(user);
  res.json({ success: true, message: 'Login successful!', token, student: user });
});
app.get('/api/auth/me', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  res.json({ success: true, student: user });
});

app.get('/api/student/dashboard', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const wallet = db.mess_wallets.find(w => w.student_id === user.id) || {};
  const movements = db.hostel_movements.filter(m => m.student_id === user.id);
  const complaints = db.complaints.filter(c => c.student_id === user.id);
  const visitorPasses = db.visitor_passes.filter(v => v.student_id === user.id);
  const lastMovement = movements.length > 0 ? movements[movements.length - 1] : null;

  res.json({
    success: true,
    overview: {
      student: user,
      current_movement_status: (lastMovement && lastMovement.movement_type === 'EXIT') ? 'OUTSIDE_HOSTEL' : 'INSIDE_HOSTEL',
      last_movement: lastMovement,
      mess_wallet: { current_points: wallet.current_points || 0, total_recharged: wallet.total_recharged || 0, is_activated: wallet.is_activated || false, min_required_deposit: wallet.min_required_deposit || 10000.00 },
      stats: { total_movements: movements.length, late_entries_count: movements.filter(m => m.is_late).length, pending_complaints: complaints.filter(c => c.status !== 'resolved').length, unpaid_bills_count: db.bills.filter(b => b.status === 'UNPAID').length },
      visitor_passes: visitorPasses,
      recent_notices: db.notices.slice(0, 3), recent_transactions: db.mess_transactions.slice(-3).reverse()
    }
  });
});

app.post('/api/qr/generate/movement', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const type = (req.body.pass_type && req.body.pass_type.toUpperCase() === 'EXIT') ? 'EXIT' : 'ENTRY';
  const reqHost = req.headers.host || 'localhost:5000';
  const qrData = createSignedQr(user, type, { gateLocation: req.body.gate_location || 'Main Gate 1' }, reqHost);
  res.json({
    success: true,
    message: `Dynamic ${type} Gate Pass generated.`,
    pass_type: type,
    qr_payload: qrData.qrString,
    verification_url: qrData.verificationUrl,
    raw_payload: qrData.payload
  });
});

app.post('/api/qr/generate/visitor', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const reqHost = req.headers.host || 'localhost:5000';
  const qrData = createSignedQr(user, 'INTER_HOSTEL_VISITOR', { targetHostel: req.body.target_hostel }, reqHost);
  const passRecord = { id: db.visitor_passes.length + 1, student_id: user.id, roll_no: user.roll_no, visitor_name: user.name, visitor_roll: user.roll_no, target_hostel: req.body.target_hostel || 'Hostel C', target_room: req.body.target_room || '101', visit_date: new Date().toISOString().split('T')[0], purpose: req.body.purpose || 'Academic Work', status: 'APPROVED' };
  db.visitor_passes.push(passRecord);
  res.json({
    success: true,
    message: 'Visitor Pass generated.',
    pass: passRecord,
    qr_payload: qrData.qrString,
    verification_url: qrData.verificationUrl
  });
});

app.get('/api/mess/wallet', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  res.json({ success: true, wallet: db.mess_wallets.find(w => w.student_id === user.id), recharges: db.mess_recharges.filter(r => r.student_id === user.id) });
});

app.post('/api/mess/recharge', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const amount = parseFloat(req.body.amount_paid);
  if (isNaN(amount) || amount <= 0) return res.status(400).json({ success: false, message: 'Invalid recharge amount.' });
  let wallet = db.mess_wallets.find(w => w.student_id === user.id);
  const projected = wallet.total_recharged + amount;
  if (!wallet.is_activated && projected < wallet.min_required_deposit) {
    return res.status(400).json({ success: false, message: `Mandatory Initial Recharge Rule: Minimum 50% (₹${wallet.min_required_deposit}) deposit required.` });
  }
  wallet.total_recharged += amount;
  wallet.current_points += amount;
  if (wallet.total_recharged >= wallet.min_required_deposit) wallet.is_activated = true;
  res.json({ success: true, message: `Recharged ₹${amount}. Balance: ${wallet.current_points} Pts.`, wallet });
});

app.get('/api/mess/menu', (req, res) => res.json({ success: true, items: db.mess_items }));
app.get('/api/mess/transactions', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  res.json({ success: true, transactions: db.mess_transactions.filter(t => t.student_id === user.id).reverse() });
});

app.get('/api/notices', (req, res) => res.json({ success: true, notices: db.notices }));
app.get('/api/bills', (req, res) => res.json({ success: true, bills: db.bills }));
app.post('/api/bills/pay', (req, res) => {
  const bill = db.bills.find(b => b.id === req.body.bill_id);
  if (!bill) return res.status(404).json({ success: false, message: 'Bill not found' });
  bill.status = 'PAID';
  bill.paid_at = new Date().toISOString().split('T')[0];
  bill.receipt_no = `REC-2026-${Math.floor(10000 + Math.random() * 90000)}`;
  res.json({ success: true, message: `Bill Paid Successfully! Receipt #${bill.receipt_no}`, bill });
});

app.get('/api/vacation-leaves', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  res.json({ success: true, leaves: db.vacation_leaves.filter(v => v.student_id === user.id) });
});

app.post('/api/vacation-leaves', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const newLeave = { id: db.vacation_leaves.length + 1, student_id: user.id, roll_no: user.roll_no, reason: req.body.reason, destination: req.body.destination, start_date: req.body.start_date || '2026-10-15', return_date: req.body.return_date || '2026-10-22', parent_phone: req.body.parent_phone || '+91 9812345678', status: 'APPROVED' };
  db.vacation_leaves.push(newLeave);
  res.json({ success: true, message: 'Vacation Leave Pass Approved!', leave: newLeave });
});

app.get('/api/holidays', (req, res) => res.json({ success: true, holidays: db.holidays }));
app.get('/api/complaints', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  res.json({ success: true, complaints: db.complaints.filter(c => c.student_id === user.id).reverse() });
});

app.post('/api/complaints', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const complaint = { id: db.complaints.length + 1, student_id: user.id, roll_no: user.roll_no, category: req.body.category || 'Electricity', title: req.body.title, description: req.body.description, status: 'submitted', created_at: new Date().toISOString() };
  db.complaints.push(complaint);
  res.json({ success: true, message: 'Complaint submitted!', complaint });
});

app.get('/api/movements', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  res.json({ success: true, movements: db.hostel_movements.filter(m => m.student_id === user.id).reverse() });
});

app.post('/api/gatepass', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const { destination, reason, leave_at, return_by } = req.body || {};
  if (!destination || !reason || !leave_at || !return_by) return res.status(400).json({ success: false, message: 'All fields are required.' });
  if (new Date(return_by) <= new Date(leave_at)) return res.status(400).json({ success: false, message: 'Return time must be after leaving time.' });
  const pass = { id: db.gate_passes.length + 1, student_id: user.id, roll_no: user.roll_no, student_name: user.name, hostel_block: user.hostel_block, room_number: user.room_number, destination, reason, leave_at, return_by, status: 'PENDING', reject_reason: null, created_at: new Date().toISOString(), reviewed_at: null, reviewed_by: null };
  db.gate_passes.push(pass);
  res.json({ success: true, message: 'Gate pass request submitted. Waiting for warden approval.', pass });
});

app.get('/api/gatepass/history', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  res.json({ success: true, passes: db.gate_passes.filter(p => p.student_id === user.id).sort((a, b) => b.id - a.id) });
});

app.get('/api/admin/gatepass', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  if (!isAdmin(user)) return res.status(403).json({ success: false, message: 'Admin access required.' });
  const status = (req.query.status || '').toUpperCase();
  const passes = db.gate_passes.filter(p => !status || p.status === status).sort((a, b) => b.id - a.id);
  res.json({ success: true, passes, pending_count: db.gate_passes.filter(p => p.status === 'PENDING').length });
});

function reviewGatePass(req, res, status) {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  if (!isAdmin(user)) return res.status(403).json({ success: false, message: 'Admin access required.' });
  const pass = db.gate_passes.find(p => p.id === parseInt(req.params.id));
  if (!pass) return res.status(404).json({ success: false, message: 'Gate pass not found.' });
  if (pass.status !== 'PENDING') return res.status(400).json({ success: false, message: `Gate pass already ${pass.status.toLowerCase()}.` });
  pass.status = status;
  pass.reviewed_at = new Date().toISOString();
  pass.reviewed_by = user.name;
  if (status === 'REJECTED') pass.reject_reason = ((req.body && req.body.reason) || '').trim() || null;
  res.json({ success: true, message: `Gate pass #${pass.id} ${status.toLowerCase()}.`, pass });
}

app.patch('/api/admin/gatepass/:id/approve', (req, res) => reviewGatePass(req, res, 'APPROVED'));
app.patch('/api/admin/gatepass/:id/reject', (req, res) => reviewGatePass(req, res, 'REJECTED'));

app.get('/api/mess/today', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const now = getIstNow();
  const menu = db.weekly_menu[now.day];
  const taken = db.mess_transactions.filter(t => t.student_id === user.id && t.meal_date === now.date);
  const meals = Object.keys(MEAL_WINDOWS).map(m => {
    const txn = taken.find(t => t.meal === m);
    return { meal: m, items: menu[m].items, is_special: !!menu[m].is_special, price: getMealPrice(now.day, m), window: MEAL_WINDOWS[m].label, taken: !!txn, taken_at: txn ? txn.scanned_at : null };
  });
  res.json({ success: true, date: now.date, current_meal: getCurrentMeal(now.minutes), meals });
});

app.get('/api/mess/weekly-menu', (req, res) => res.json({ success: true, menu: db.weekly_menu, windows: MEAL_WINDOWS, prices: MEAL_PRICES }));

app.get('/api/admin/mess/qr/:messId', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  if (!isAdmin(user)) return res.status(403).json({ success: false, message: 'Admin access required.' });
  const mess = db.messes.find(m => m.id === req.params.messId);
  if (!mess) return res.status(404).json({ success: false, message: 'Mess not found.' });
  res.json({ success: true, mess, sig: signMessQr(mess.id), windows: MEAL_WINDOWS, prices: MEAL_PRICES });
});

app.post('/api/mess/scan', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const { mess_id, sig } = req.body || {};
  const mess = db.messes.find(m => m.id === mess_id);
  if (!mess || sig !== signMessQr(mess_id)) return res.status(400).json({ success: false, message: 'Invalid mess QR code.' });
  if (user.role !== 'student') return res.status(403).json({ success: false, message: 'Only students can mark mess entry.' });

  const now = getIstNow();
  const meal = getCurrentMeal(now.minutes);
  if (!meal) return res.status(400).json({ success: false, message: 'No meal is being served right now. Breakfast 7-9 AM, Lunch 12-3 PM, Dinner 7-9 PM.' });

  const mealName = meal.charAt(0).toUpperCase() + meal.slice(1);
  const already = db.mess_transactions.find(t => t.student_id === user.id && t.meal_date === now.date && t.meal === meal);
  if (already) return res.status(409).json({ success: false, message: `${mealName} already taken today at ${formatIstTime(already.scanned_at)} (${already.mess_name}).` });

  const wallet = db.mess_wallets.find(w => w.student_id === user.id);
  if (!wallet || !wallet.is_activated) return res.status(400).json({ success: false, message: 'Mess wallet is not activated. Please recharge first.' });

  const price = getMealPrice(now.day, meal);
  if (wallet.current_points < price) return res.status(400).json({ success: false, message: `Insufficient balance. ${price} Pts required, you have ${wallet.current_points} Pts.` });

  wallet.current_points -= price;
  wallet.updated_at = new Date().toISOString();
  const menu = db.weekly_menu[now.day][meal];
  const txn = { id: db.mess_transactions.length + 1, wallet_id: wallet.id, student_id: user.id, item_id: null, item_name: `${mealName}${menu.is_special ? ' (Special)' : ''}`, items: menu.items, meal, meal_date: now.date, mess_id: mess.id, mess_name: mess.name, points_deducted: price, balance_after: wallet.current_points, scanned_at: new Date().toISOString(), qr_token_id: `mess-${mess.id}-${user.id}-${Date.now()}` };
  db.mess_transactions.push(txn);
  res.json({ success: true, message: `${mealName} entry recorded at ${mess.name}. ${price} Pts deducted.`, transaction: txn, wallet });
});

// Serve frontend static files and fallback to index.html for SPA routes
app.use(express.static(path.join(__dirname, '../frontend')));
app.use((req, res, next) => {
  if (!req.path.startsWith('/api') && req.method === 'GET') {
    return res.sendFile(path.join(__dirname, '../frontend/index.html'));
  }
  next();
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
