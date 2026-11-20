// code/backend/server.js
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'campusedge_secret_key_2026';
const QR_SECRET = process.env.QR_HMAC_SECRET || 'campusedge_qr_hmac_secret_8832';

const db = {
  qr_tokens: [],
  hostel_movements: [
    { id: 1, student_id: 1, roll_no: '1024170407', movement_type: 'EXIT', gate_location: 'Main Gate 1', scanned_at: new Date(Date.now() - 14400000).toISOString(), scanned_by_guard: 'Guard Rajesh', is_late: false, late_minutes: 0, qr_token_id: 'pass-init-1' },
    { id: 2, student_id: 1, roll_no: '1024170407', movement_type: 'ENTRY', gate_location: 'Main Gate 1', scanned_at: new Date(Date.now() - 7200000).toISOString(), scanned_by_guard: 'Guard Suresh', is_late: true, late_minutes: 35, qr_token_id: 'pass-init-2' }
  ],
  mess_wallets: [
    { id: 1, student_id: 1, total_semester_fee: 20000.00, min_required_deposit: 10000.00, total_recharged: 12000.00, current_points: 12000.00, is_activated: true, updated_at: new Date().toISOString() }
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
  mess_transactions: [],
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

function isGuard(user) {
  return user && (user.role === 'guard' || user.role === 'admin');
}

let DatabaseSync;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch (e) {
  console.error(`CampusEDGE needs Node.js 22.5 or newer (built-in SQLite). You have ${process.version}.`);
  process.exit(1);
}

const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const sql = new DatabaseSync(process.env.DB_FILE || path.join(DATA_DIR, 'campusedge.db'));

sql.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roll_no TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin', 'guard')),
    gender TEXT CHECK (gender IN ('M', 'F')),
    cgpa REAL CHECK (cgpa BETWEEN 0 AND 10),
    hostel_block TEXT DEFAULT 'Not Allotted',
    room_number TEXT DEFAULT '-',
    phone TEXT,
    guardian_name TEXT,
    guardian_phone TEXT,
    address TEXT,
    course TEXT,
    year TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS allotment_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    leader_id INTEGER NOT NULL REFERENCES users(id),
    gender TEXT NOT NULL CHECK (gender IN ('M', 'F')),
    invite_code TEXT NOT NULL UNIQUE,
    preferences TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS group_members (
    group_id INTEGER NOT NULL REFERENCES allotment_groups(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    joined_at TEXT NOT NULL,
    PRIMARY KEY (group_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS allotment_round (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ALLOTTED', 'PUBLISHED')),
    run_at TEXT,
    published_at TEXT
  );

  CREATE TABLE IF NOT EXISTS allotment_results (
    group_id INTEGER PRIMARY KEY REFERENCES allotment_groups(id) ON DELETE CASCADE,
    rank INTEGER NOT NULL,
    avg_cgpa REAL NOT NULL,
    room_id TEXT,
    pref_rank INTEGER,
    note TEXT,
    reason TEXT
  );

  CREATE TABLE IF NOT EXISTS allotment_previous (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    hostel_block TEXT,
    room_number TEXT
  );

  CREATE TABLE IF NOT EXISTS allotment_assignments (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    group_id INTEGER NOT NULL REFERENCES allotment_groups(id) ON DELETE CASCADE,
    room_id TEXT NOT NULL
  );

  INSERT OR IGNORE INTO allotment_round (id, status) VALUES (1, 'OPEN');
`);

const q = {
  get: (query, ...params) => sql.prepare(query).get(...params),
  all: (query, ...params) => sql.prepare(query).all(...params),
  run: (query, ...params) => sql.prepare(query).run(...params)
};

function transaction(fn) {
  sql.exec('BEGIN');
  try {
    const result = fn();
    sql.exec('COMMIT');
    return result;
  } catch (e) {
    sql.exec('ROLLBACK');
    throw e;
  }
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}

function checkPassword(password, stored) {
  const [salt, hash] = (stored || '').split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

const USER_FIELDS = 'id, roll_no, name, email, role, gender, cgpa, hostel_block, room_number, phone, guardian_name, guardian_phone, address, course, year, created_at';

function getUser(id) {
  const row = q.get(`SELECT ${USER_FIELDS} FROM users WHERE id = ?`, id);
  return row ? { ...row } : null;
}

const ROOM_TYPES = {
  SINGLE_AC: { label: 'Single AC', capacity: 1 },
  SINGLE: { label: 'Single Non-AC', capacity: 1 },
  DOUBLE_AC: { label: '2-Seater AC', capacity: 2 },
  TRIPLE: { label: '3-Seater', capacity: 3 },
  QUAD: { label: '4-Seater', capacity: 4 }
};
const MAX_GROUP_SIZE = 4;

const HOSTELS = [
  { id: 'A', name: 'Hostel A', gender: 'M', layout: { SINGLE_AC: 3, SINGLE: 4, DOUBLE_AC: 6, TRIPLE: 5, QUAD: 7 } },
  { id: 'B', name: 'Hostel B', gender: 'M', layout: { SINGLE_AC: 2, SINGLE: 4, DOUBLE_AC: 5, TRIPLE: 6, QUAD: 6 } },
  { id: 'C', name: 'Hostel C', gender: 'F', layout: { SINGLE_AC: 3, SINGLE: 3, DOUBLE_AC: 5, TRIPLE: 4, QUAD: 6 } },
  { id: 'D', name: 'Hostel D', gender: 'F', layout: { SINGLE_AC: 2, SINGLE: 3, DOUBLE_AC: 5, TRIPLE: 4, QUAD: 5 } }
];

function buildRooms() {
  const rooms = [];
  HOSTELS.forEach(h => {
    let i = 0;
    Object.keys(ROOM_TYPES).forEach(type => {
      for (let n = 0; n < (h.layout[type] || 0); n++) {
        const floor = 1 + Math.floor(i / 10);
        const number = `${floor}${String((i % 10) + 1).padStart(2, '0')}`;
        rooms.push({ id: `${h.id}-${number}`, hostel_id: h.id, number, type, capacity: ROOM_TYPES[type].capacity });
        i++;
      }
    });
  });
  return rooms;
}

const ROOMS = buildRooms();

function seededRandom(seed) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

function newInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from({ length: 6 }, () => chars[crypto.randomInt(chars.length)]).join('');
  } while (q.get('SELECT 1 FROM allotment_groups WHERE invite_code = ?', code));
  return code;
}

const insertUserSql = `INSERT INTO users (roll_no, name, email, password_hash, role, gender, cgpa, hostel_block, room_number, phone, guardian_name, guardian_phone, address, course, year)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

function seedDatabase() {
  if (q.get('SELECT COUNT(*) AS n FROM users').n > 0) return;
  console.log('First run: creating demo data in data/campusedge.db ...');
  const rand = seededRandom(2026);
  const pick = arr => arr[Math.floor(rand() * arr.length)];
  const boys = ['Aarav', 'Arjun', 'Kabir', 'Rohan', 'Vihaan', 'Ishaan', 'Aditya', 'Karan', 'Manav', 'Dhruv', 'Harsh', 'Yash', 'Siddharth', 'Kunal', 'Pranav', 'Rahul', 'Gurpreet', 'Jaskaran', 'Armaan', 'Nikhil'];
  const girls = ['Ananya', 'Diya', 'Ishita', 'Kavya', 'Meera', 'Riya', 'Saanvi', 'Tanya', 'Simran', 'Jasleen', 'Aditi', 'Nisha', 'Pooja', 'Sneha', 'Harleen', 'Muskan', 'Navya', 'Prisha', 'Khushi', 'Avneet'];
  const surnames = ['Sharma', 'Verma', 'Singh', 'Gupta', 'Kohli', 'Bansal', 'Mehta', 'Arora', 'Malhotra', 'Chopra', 'Sethi', 'Gill', 'Sandhu', 'Jain', 'Kapoor', 'Bhatia', 'Saini', 'Grewal', 'Dhillon', 'Khanna'];
  const groupNames = ['Night Owls', 'Code Crew', 'Chai Squad', 'Backbenchers', 'The Debuggers', 'Hostel Hustlers', 'Midnight Maggi', 'Room Raiders', 'Lab Rats', 'Exam Warriors', 'Byte Club', 'Wi-Fi Hunters', 'Canteen Kings', 'Quiet Corner', 'Study Buddies'];
  const demoHash = hashPassword('student123');

  transaction(() => {
    const insertUser = sql.prepare(insertUserSql);
    insertUser.run('1024170407', 'Naman Bansal', 'naman@campusedge.edu', demoHash, 'student', 'M', 8.62, 'Hostel J', '213', '+91 8427338684', 'Deepak Bansal', '+91 9812345678', 'Budhlada, Mansa, Punjab', 'B.Tech Computer Science & Engineering', '3rd Year (Semester 5)');
    insertUser.run('WARDEN01', 'Hostel Warden', 'warden@campusedge.edu', hashPassword('admin123'), 'admin', null, null, 'Hostel J', 'Office', '+91 9876500000', null, null, null, null, null);
    insertUser.run('GUARD01', 'Guard Rajesh Singh', 'guard@campusedge.edu', hashPassword('guard123'), 'guard', 'M', null, 'Main Gate 1', 'Security Post', '+91 9876543210', null, null, 'Main Security Gate, TIET', null, null);

    const students = [];
    for (let i = 0; i < 200; i++) {
      const gender = i < 110 ? 'M' : 'F';
      const first = pick(gender === 'M' ? boys : girls);
      const last = pick(surnames);
      const roll = String(1024171000 + i);
      const cgpa = Math.round((5.5 + rand() * 4.4) * 100) / 100;
      const r = insertUser.run(roll, `${first} ${last}`, `${first.toLowerCase()}.${roll.slice(-4)}@campusedge.edu`, demoHash, 'student', gender, cgpa, 'Not Allotted', '-', null, null, null, null, 'B.Tech Computer Science & Engineering', '2nd Year (Semester 3)');
      students.push({ id: Number(r.lastInsertRowid), gender });
    }

    const insertGroup = sql.prepare('INSERT INTO allotment_groups (name, leader_id, gender, invite_code, preferences, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    const insertMember = sql.prepare('INSERT INTO group_members (group_id, user_id, joined_at) VALUES (?, ?, ?)');
    let created = Date.now() - 86400000 * 7;
    let count = 0;
    ['M', 'F'].forEach(gender => {
      const pool = students.filter(s => s.gender === gender).sort(() => rand() - 0.5);
      const hostelIds = HOSTELS.filter(h => h.gender === gender).map(h => h.id);
      while (pool.length) {
        const r = rand();
        const size = r < 0.08 ? 0 : r < 0.18 ? 1 : r < 0.38 ? 2 : r < 0.58 ? 3 : 4;
        if (size === 0) { pool.shift(); continue; }
        const members = pool.splice(0, size);
        created += Math.floor(rand() * 3600000);
        count++;
        const at = new Date(created).toISOString();
        const prefs = rand() < 0.5 ? hostelIds : [...hostelIds].reverse();
        const g = insertGroup.run(`${pick(groupNames)} ${count}`, members[0].id, gender, newInviteCode(), JSON.stringify(prefs), at);
        members.forEach(m => insertMember.run(Number(g.lastInsertRowid), m.id, at));
      }
    });
  });
  console.log('Demo data ready: 1 demo student, 1 warden, 200 allotment students.');
}

seedDatabase();

// Ensure demo guard exists even if database was created previously
if (!q.get('SELECT 1 FROM users WHERE roll_no = ?', 'GUARD01')) {
  q.run(insertUserSql, 'GUARD01', 'Guard Rajesh Singh', 'guard@campusedge.edu', hashPassword('guard123'), 'guard', 'M', null, 'Main Gate 1', 'Security Post', '+91 9876543210', null, null, 'Main Security Gate, TIET', null, null);
  console.log('Demo security guard ensured: guard@campusedge.edu / guard123');
}

const GROUP_SUMMARY_SQL = `
  SELECT g.id, g.name, g.gender, g.leader_id, g.invite_code, g.preferences, g.created_at,
         COUNT(gm.user_id) AS size, ROUND(AVG(u.cgpa), 2) AS avg_cgpa
  FROM allotment_groups g
  JOIN group_members gm ON gm.group_id = g.id
  JOIN users u ON u.id = gm.user_id`;

function parseGroup(row) {
  return row ? { ...row, preferences: JSON.parse(row.preferences) } : null;
}

function groupSummaries() {
  return q.all(`${GROUP_SUMMARY_SQL} GROUP BY g.id`).map(parseGroup);
}

function getGroupSummary(groupId) {
  return parseGroup(q.get(`${GROUP_SUMMARY_SQL} WHERE g.id = ? GROUP BY g.id`, groupId));
}

function findUserGroup(userId) {
  const row = q.get('SELECT group_id FROM group_members WHERE user_id = ?', userId);
  return row ? getGroupSummary(row.group_id) : null;
}

function groupMembers(groupId) {
  return q.all(`SELECT u.id, u.name, u.roll_no, u.cgpa, u.hostel_block, u.room_number
    FROM group_members gm JOIN users u ON u.id = gm.user_id
    WHERE gm.group_id = ? ORDER BY gm.joined_at, u.id`, groupId).map(r => ({ ...r }));
}

function roundState() {
  return { ...q.get('SELECT status, run_at, published_at FROM allotment_round WHERE id = 1') };
}

function hostelName(id) {
  const h = HOSTELS.find(x => x.id === id);
  return h ? h.name : id;
}

function describeRoom(roomId) {
  const room = ROOMS.find(r => r.id === roomId);
  if (!room) return null;
  return { id: room.id, hostel_id: room.hostel_id, hostel: hostelName(room.hostel_id), number: room.number, type: room.type, type_label: ROOM_TYPES[room.type].label, capacity: room.capacity };
}

function publicGroup(group, viewerId) {
  return {
    id: group.id,
    name: group.name,
    gender: group.gender,
    size: group.size,
    max_size: MAX_GROUP_SIZE,
    avg_cgpa: group.avg_cgpa,
    leader_id: group.leader_id,
    is_leader: group.leader_id === viewerId,
    invite_code: group.invite_code,
    preferences: group.preferences,
    created_at: group.created_at,
    members: groupMembers(group.id).map(m => ({ id: m.id, name: m.name, roll_no: m.roll_no, cgpa: m.cgpa, is_leader: m.id === group.leader_id }))
  };
}

function splitRooms(freeRooms, size) {
  const pool = [...freeRooms].sort((a, b) => b.capacity - a.capacity);
  const picked = [];
  let left = size;
  while (left > 0) {
    const room = pool.find(r => r.capacity <= left) || pool.filter(r => r.capacity > left).sort((a, b) => a.capacity - b.capacity)[0];
    if (!room) return null;
    picked.push(room);
    pool.splice(pool.indexOf(room), 1);
    left -= room.capacity;
  }
  return picked;
}

function runAllotment() {
  const taken = new Set();
  const rows = [];
  const assignments = [];
  const ranked = groupSummaries().sort((a, b) => b.avg_cgpa - a.avg_cgpa || a.created_at.localeCompare(b.created_at) || a.id - b.id);

  ranked.forEach((group, index) => {
    const block = HOSTELS.filter(h => h.gender === group.gender).map(h => h.id);
    const prefs = group.preferences.filter(id => block.includes(id));
    const order = [...prefs, ...block.filter(id => !prefs.includes(id))];
    const free = ids => ROOMS.filter(r => ids.includes(r.hostel_id) && !taken.has(r.id));
    let rooms = null;
    let note = null;

    for (const hid of order) {
      const room = free([hid]).find(r => r.capacity === group.size);
      if (room) { rooms = [room]; break; }
    }
    if (!rooms) {
      for (const hid of order) {
        const room = free([hid]).filter(r => r.capacity > group.size).sort((a, b) => a.capacity - b.capacity)[0];
        if (room) { rooms = [room]; note = `Larger room: ${group.size} student(s) in a ${room.capacity}-seater`; break; }
      }
    }
    if (!rooms) {
      const options = order.map(hid => splitRooms(free([hid]), group.size)).filter(Boolean);
      rooms = options.sort((a, b) => a.length - b.length)[0] || splitRooms(free(order), group.size);
      if (rooms) note = `Split across ${rooms.length} rooms: ${rooms.map(r => r.id).join(', ')}`;
    }

    if (!rooms) {
      rows.push([group.id, index + 1, group.avg_cgpa, null, null, null, 'No beds left in your hostel block']);
      return;
    }

    rooms.forEach(r => taken.add(r.id));
    const prefRank = prefs.indexOf(rooms[0].hostel_id) + 1 || null;
    if (!prefRank) note = note ? `Outside preferences · ${note}` : 'Outside preferences (preferred hostels were full)';
    rows.push([group.id, index + 1, group.avg_cgpa, rooms[0].id, prefRank, note, null]);

    const members = groupMembers(group.id);
    let m = 0;
    rooms.forEach(room => {
      for (let seat = 0; seat < room.capacity && m < members.length; seat++, m++) {
        assignments.push([members[m].id, group.id, room.id]);
      }
    });
  });

  transaction(() => {
    q.run('DELETE FROM allotment_assignments');
    q.run('DELETE FROM allotment_results');
    const insert = sql.prepare('INSERT INTO allotment_results (group_id, rank, avg_cgpa, room_id, pref_rank, note, reason) VALUES (?, ?, ?, ?, ?, ?, ?)');
    rows.forEach(r => insert.run(...r));
    const assign = sql.prepare('INSERT INTO allotment_assignments (user_id, group_id, room_id) VALUES (?, ?, ?)');
    assignments.forEach(a => assign.run(...a));
    q.run("UPDATE allotment_round SET status = 'ALLOTTED', run_at = ?, published_at = NULL WHERE id = 1", new Date().toISOString());
  });
  return { allotted: rows.filter(r => r[3]).length, unallotted: rows.filter(r => !r[3]).length, split: rows.filter(r => r[5] && r[5].includes('Split')).length };
}

function formatIstTime(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
}

function generateToken(user) {
  const payload = { id: user.id, role: user.role, exp: Date.now() + 7 * 86400000 };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('hex');
  return `${body}.${signature}`;
}

function verifyAuthToken(req) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.substring(7) : null;
  if (!token) return null;
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('hex');
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return getUser(payload.id);
  } catch (e) {
    return null;
  }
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
  const { email, roll_no, rollNo, username, identifier, password } = req.body || {};
  const loginId = String(email || roll_no || rollNo || username || identifier || '').trim();
  if (!loginId || !password) return res.status(400).json({ success: false, message: 'Enter your email / roll number and password.' });
  const row = q.get('SELECT id, password_hash FROM users WHERE email = ? COLLATE NOCASE OR roll_no = ?', loginId, loginId.toUpperCase());
  if (!row || !checkPassword(String(password), row.password_hash)) {
    return res.status(401).json({ success: false, message: 'Invalid Email, Roll Number or Password.' });
  }
  const user = getUser(row.id);
  res.json({ success: true, message: 'Login successful!', token: generateToken(user), student: user });
});

app.post('/api/auth/register', (req, res) => {
  const b = req.body || {};
  const clean = v => String(v ?? '').trim();
  const data = {
    name: clean(b.name).replace(/\s+/g, ' '),
    roll_no: clean(b.roll_no),
    email: clean(b.email).toLowerCase(),
    password: String(b.password ?? ''),
    gender: clean(b.gender).toUpperCase(),
    cgpa: Number(b.cgpa),
    phone: clean(b.phone) || null,
    guardian_name: clean(b.guardian_name) || null,
    guardian_phone: clean(b.guardian_phone) || null,
    address: clean(b.address) || null,
    course: clean(b.course) || 'B.Tech Computer Science & Engineering',
    year: clean(b.year) || '1st Year (Semester 1)'
  };
  const phoneOk = v => !v || /^\+?[\d\s-]{10,16}$/.test(v);
  const errors = [];
  if (data.name.length < 3) errors.push('Enter your full name.');
  if (!/^\d{9,12}$/.test(data.roll_no)) errors.push('Roll number must be 9 to 12 digits.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push('Enter a valid email address.');
  if (data.password.length < 8) errors.push('Password must be at least 8 characters.');
  if (!['M', 'F'].includes(data.gender)) errors.push('Select your gender.');
  if (clean(b.cgpa) === '' || !(data.cgpa >= 0 && data.cgpa <= 10)) errors.push('CGPA must be between 0 and 10.');
  if (!phoneOk(data.phone)) errors.push('Enter a valid phone number.');
  if (!phoneOk(data.guardian_phone)) errors.push("Enter a valid guardian's phone number.");
  if (errors.length) return res.status(400).json({ success: false, message: errors[0], errors });
  if (q.get('SELECT 1 FROM users WHERE email = ? COLLATE NOCASE', data.email)) return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
  if (q.get('SELECT 1 FROM users WHERE roll_no = ?', data.roll_no)) return res.status(409).json({ success: false, message: 'An account with this roll number already exists.' });

  const result = q.run(insertUserSql,
    data.roll_no, data.name, data.email, hashPassword(data.password), 'student', data.gender, Math.round(data.cgpa * 100) / 100,
    'Not Allotted', '-', data.phone, data.guardian_name, data.guardian_phone, data.address, data.course, data.year);
  const user = getUser(Number(result.lastInsertRowid));
  res.status(201).json({ success: true, message: `Welcome to CampusEDGE, ${user.name}!`, token: generateToken(user), student: user });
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
  if (!wallet) {
    wallet = { id: db.mess_wallets.length + 1, student_id: user.id, total_semester_fee: 20000.00, min_required_deposit: 10000.00, total_recharged: 0, current_points: 0, is_activated: false, updated_at: new Date().toISOString() };
    db.mess_wallets.push(wallet);
  }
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

// ==========================================
// SECURITY GUARD PORTAL API ENDPOINTS
// ==========================================

app.get('/api/guard/dashboard', (req, res) => {
  const guard = requireGuard(req, res);
  if (!guard) return;

  const ist = getIstNow();
  const curfewMinutes = 20 * 60 + 30; // 8:30 PM = 1230 minutes
  const isCurfewActive = ist.minutes >= curfewMinutes;

  const todayDate = ist.date;
  const todayMovements = db.hostel_movements.filter(m => (m.scanned_at || '').startsWith(todayDate));
  const lateEntries = db.hostel_movements.filter(m => m.is_late);

  const lastMovementByRoll = new Map();
  db.hostel_movements.forEach(m => {
    lastMovementByRoll.set(m.roll_no, m);
  });
  let outsideCount = 0;
  lastMovementByRoll.forEach(m => {
    if (m.movement_type === 'EXIT') outsideCount++;
  });

  res.json({
    success: true,
    guard: {
      id: guard.id,
      name: guard.name,
      roll_no: guard.roll_no,
      role: guard.role,
      gate_location: guard.hostel_block || 'Main Gate 1',
      phone: guard.phone
    },
    system_status: {
      ist_date: ist.date,
      ist_time: formatIstTime(new Date()),
      curfew_cutoff: '8:30 PM (20:30 IST)',
      is_curfew_active: isCurfewActive
    },
    stats: {
      total_movements_today: todayMovements.length || db.hostel_movements.length,
      late_entries_count: lateEntries.length,
      students_outside: outsideCount
    },
    recent_movements: [...db.hostel_movements].reverse().slice(0, 30),
    active_late_violations: lateEntries.slice(-10).reverse()
  });
});

app.post('/api/guard/verify-scan', (req, res) => {
  const guard = requireGuard(req, res);
  if (!guard) return;

  let rawData = req.body.qr_data || '';
  if (!rawData) return res.status(400).json({ success: false, message: 'Please provide QR Pass data.' });

  if (rawData.includes('data=')) {
    try {
      const url = new URL(rawData.startsWith('http') ? rawData : `http://localhost/${rawData}`);
      rawData = url.searchParams.get('data') || rawData;
    } catch (e) {
      const idx = rawData.indexOf('data=');
      rawData = rawData.substring(idx + 5).split('&')[0];
    }
  }

  try {
    const decodedStr = Buffer.from(decodeURIComponent(rawData), 'base64').toString('utf-8');
    const payload = JSON.parse(decodedStr);

    if (!payload || !payload.signature || !payload.expiresAt) {
      return res.status(400).json({ success: false, message: 'Malformed QR Pass Payload.' });
    }

    const isExpired = Date.now() > payload.expiresAt;
    const rawSig = `${payload.tokenId}:${payload.studentId}:${payload.rollNo}:${payload.email}:${payload.passType}:${payload.issuedAt}:${payload.expiresAt}`;
    const expectedSig = crypto.createHmac('sha256', QR_SECRET).update(rawSig).digest('hex');
    const isSignatureValid = (expectedSig === payload.signature);

    const student = getUser(payload.studentId) || q.get('SELECT * FROM users WHERE roll_no = ?', payload.rollNo);

    const ist = getIstNow();
    const curfewMinutes = 20 * 60 + 30; // 8:30 PM
    const isLate = (payload.passType === 'ENTRY' && ist.minutes > curfewMinutes);
    const lateMinutes = isLate ? (ist.minutes - curfewMinutes) : 0;

    const approvedPass = db.gate_passes.find(p => p.roll_no === payload.rollNo && p.status === 'APPROVED');

    return res.json({
      success: true,
      valid: isSignatureValid && !isExpired,
      isExpired,
      isSignatureValid,
      isLate,
      lateMinutes,
      payload,
      approvedGatePass: approvedPass || null,
      student: student ? {
        id: student.id,
        name: student.name,
        roll_no: student.roll_no,
        email: student.email,
        hostel_block: student.hostel_block,
        room_number: student.room_number,
        phone: student.phone,
        guardian_phone: student.guardian_phone
      } : {
        name: payload.studentName,
        roll_no: payload.rollNo,
        email: payload.email,
        hostel_block: payload.hostelBlock,
        room_number: payload.roomNumber
      }
    });
  } catch (e) {
    return res.status(400).json({ success: false, message: 'Invalid or corrupted QR pass data.' });
  }
});

app.post('/api/guard/record-movement', (req, res) => {
  const guard = requireGuard(req, res);
  if (!guard) return;

  const { student_id, roll_no, movement_type, gate_location, qr_token_id, notes } = req.body || {};
  if (!roll_no || !movement_type) {
    return res.status(400).json({ success: false, message: 'Roll number and movement type (ENTRY/EXIT) are required.' });
  }

  const student = (student_id ? getUser(student_id) : null) || q.get('SELECT * FROM users WHERE roll_no = ?', roll_no);
  if (!student) {
    return res.status(404).json({ success: false, message: `Student with roll number ${roll_no} not found.` });
  }

  const type = movement_type.toUpperCase() === 'EXIT' ? 'EXIT' : 'ENTRY';
  const ist = getIstNow();
  const curfewMinutes = 20 * 60 + 30; // 8:30 PM
  const isLate = (type === 'ENTRY' && ist.minutes > curfewMinutes);
  const lateMinutes = isLate ? (ist.minutes - curfewMinutes) : 0;

  const movementRecord = {
    id: db.hostel_movements.length + 1,
    student_id: student.id,
    roll_no: student.roll_no,
    student_name: student.name,
    hostel_block: student.hostel_block || 'Hostel J',
    room_number: student.room_number || '-',
    movement_type: type,
    gate_location: gate_location || guard.hostel_block || 'Main Gate 1',
    scanned_at: new Date().toISOString(),
    scanned_by_guard: guard.name,
    is_late: isLate,
    late_minutes: lateMinutes,
    qr_token_id: qr_token_id || `guard-scan-${Date.now()}`,
    notes: notes || (isLate ? `Entry after 8:30 PM curfew (${lateMinutes} mins late)` : 'Authorized movement')
  };

  db.hostel_movements.push(movementRecord);

  res.json({
    success: true,
    message: `${type} movement logged successfully for ${student.name} (${student.roll_no})${isLate ? ` [FLAGGED LATE: +${lateMinutes}m]` : ''}.`,
    movement: movementRecord
  });
});

app.get('/api/guard/students/search', (req, res) => {
  const guard = requireGuard(req, res);
  if (!guard) return;

  const query = String(req.query.q || '').trim();
  if (!query) return res.json({ success: true, students: [] });

  const rows = q.all(`SELECT id, roll_no, name, email, gender, hostel_block, room_number, phone, guardian_phone, course, year
    FROM users WHERE (roll_no LIKE ? OR name LIKE ?) AND role = 'student' LIMIT 10`, `%${query}%`, `%${query}%`);

  const results = rows.map(s => {
    const moves = db.hostel_movements.filter(m => m.student_id === s.id);
    const last = moves.length > 0 ? moves[moves.length - 1] : null;
    const currentStatus = (last && last.movement_type === 'EXIT') ? 'OUTSIDE_HOSTEL' : 'INSIDE_HOSTEL';
    return {
      ...s,
      current_movement_status: currentStatus,
      last_movement: last
    };
  });

  res.json({ success: true, students: results });
});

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

function requireStudent(req, res) {
  const user = verifyAuthToken(req);
  if (!user) { res.status(401).json({ success: false, message: 'Unauthorized' }); return null; }
  if (user.role !== 'student' || !user.gender) { res.status(403).json({ success: false, message: 'Only students can take part in hostel allotment.' }); return null; }
  return user;
}

function requireAdmin(req, res) {
  const user = verifyAuthToken(req);
  if (!user) { res.status(401).json({ success: false, message: 'Unauthorized' }); return null; }
  if (!isAdmin(user)) { res.status(403).json({ success: false, message: 'Admin access required.' }); return null; }
  return user;
}

function requireGuard(req, res) {
  const user = verifyAuthToken(req);
  if (!user) { res.status(401).json({ success: false, message: 'Unauthorized' }); return null; }
  if (!isGuard(user)) { res.status(403).json({ success: false, message: 'Security Guard access required.' }); return null; }
  return user;
}

function requireOpenRound(res) {
  if (roundState().status !== 'OPEN') {
    res.status(400).json({ success: false, message: 'Group changes are locked because the allotment has already been run.' });
    return false;
  }
  return true;
}

function hostelSummary(h) {
  const rooms = ROOMS.filter(r => r.hostel_id === h.id);
  return {
    id: h.id,
    name: h.name,
    gender: h.gender,
    beds: rooms.reduce((sum, r) => sum + r.capacity, 0),
    room_types: Object.keys(ROOM_TYPES).map(type => ({ type, label: ROOM_TYPES[type].label, capacity: ROOM_TYPES[type].capacity, count: rooms.filter(r => r.type === type).length })).filter(t => t.count > 0)
  };
}

app.get('/api/allotment/hostels', (req, res) => {
  const user = verifyAuthToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  res.json({ success: true, hostels: HOSTELS.map(hostelSummary) });
});

app.get('/api/allotment/me', (req, res) => {
  const user = requireStudent(req, res);
  if (!user) return;
  const round = roundState();
  const group = findUserGroup(user.id);
  const response = {
    success: true,
    status: round.status,
    published_at: round.published_at,
    student: { id: user.id, name: user.name, roll_no: user.roll_no, gender: user.gender, cgpa: user.cgpa },
    eligible_hostels: HOSTELS.filter(h => h.gender === user.gender).map(hostelSummary),
    group: group ? publicGroup(group, user.id) : null,
    result: null
  };
  if (group && round.status === 'PUBLISHED') {
    const r = q.get('SELECT * FROM allotment_results WHERE group_id = ?', group.id);
    const mine = q.get('SELECT room_id FROM allotment_assignments WHERE user_id = ?', user.id);
    if (r && r.room_id && mine) {
      const others = q.all(`SELECT u.name, u.roll_no, a.room_id FROM allotment_assignments a JOIN users u ON u.id = a.user_id
        WHERE a.group_id = ? AND a.user_id != ? ORDER BY u.name`, group.id, user.id);
      response.result = {
        allotted: true, rank: r.rank, pref_rank: r.pref_rank, note: r.note || '',
        room: describeRoom(mine.room_id),
        roommates: others.filter(o => o.room_id === mine.room_id).map(o => ({ name: o.name, roll_no: o.roll_no })),
        group_elsewhere: others.filter(o => o.room_id !== mine.room_id).map(o => ({ name: o.name, room: describeRoom(o.room_id) }))
      };
    } else if (r) {
      response.result = { allotted: false, rank: r.rank, reason: r.reason };
    }
  }
  res.json(response);
});

app.post('/api/allotment/group', (req, res) => {
  const user = requireStudent(req, res);
  if (!user || !requireOpenRound(res)) return;
  if (findUserGroup(user.id)) return res.status(400).json({ success: false, message: 'You are already in a group. Leave it first.' });
  const name = String((req.body && req.body.name) || '').trim().slice(0, 40);
  if (!name) return res.status(400).json({ success: false, message: 'Group name is required.' });
  const now = new Date().toISOString();
  const prefs = HOSTELS.filter(h => h.gender === user.gender).map(h => h.id);
  const groupId = transaction(() => {
    const g = q.run('INSERT INTO allotment_groups (name, leader_id, gender, invite_code, preferences, created_at) VALUES (?, ?, ?, ?, ?, ?)', name, user.id, user.gender, newInviteCode(), JSON.stringify(prefs), now);
    q.run('INSERT INTO group_members (group_id, user_id, joined_at) VALUES (?, ?, ?)', Number(g.lastInsertRowid), user.id, now);
    return Number(g.lastInsertRowid);
  });
  res.status(201).json({ success: true, message: `Group "${name}" created. Share the invite link with your friends.`, group: publicGroup(getGroupSummary(groupId), user.id) });
});

app.post('/api/allotment/group/join', (req, res) => {
  const user = requireStudent(req, res);
  if (!user || !requireOpenRound(res)) return;
  if (findUserGroup(user.id)) return res.status(400).json({ success: false, message: 'You are already in a group. Leave it first.' });
  const code = String((req.body && req.body.code) || '').trim().toUpperCase();
  const row = q.get('SELECT id FROM allotment_groups WHERE invite_code = ?', code);
  if (!row) return res.status(404).json({ success: false, message: 'Invalid invite code.' });
  const group = getGroupSummary(row.id);
  if (group.gender !== user.gender) return res.status(400).json({ success: false, message: 'This group is for a different hostel block (boys/girls).' });
  if (group.size >= MAX_GROUP_SIZE) return res.status(400).json({ success: false, message: `This group is full (max ${MAX_GROUP_SIZE}).` });
  q.run('INSERT INTO group_members (group_id, user_id, joined_at) VALUES (?, ?, ?)', group.id, user.id, new Date().toISOString());
  res.json({ success: true, message: `You joined "${group.name}".`, group: publicGroup(getGroupSummary(group.id), user.id) });
});

app.post('/api/allotment/group/leave', (req, res) => {
  const user = requireStudent(req, res);
  if (!user || !requireOpenRound(res)) return;
  const group = findUserGroup(user.id);
  if (!group) return res.status(400).json({ success: false, message: 'You are not in a group.' });
  transaction(() => {
    q.run('DELETE FROM group_members WHERE user_id = ?', user.id);
    const next = q.get('SELECT user_id FROM group_members WHERE group_id = ? ORDER BY joined_at, user_id LIMIT 1', group.id);
    if (!next) q.run('DELETE FROM allotment_groups WHERE id = ?', group.id);
    else if (group.leader_id === user.id) q.run('UPDATE allotment_groups SET leader_id = ? WHERE id = ?', next.user_id, group.id);
  });
  res.json({ success: true, message: `You left "${group.name}".` });
});

app.put('/api/allotment/group/preferences', (req, res) => {
  const user = requireStudent(req, res);
  if (!user || !requireOpenRound(res)) return;
  const group = findUserGroup(user.id);
  if (!group) return res.status(400).json({ success: false, message: 'You are not in a group.' });
  if (group.leader_id !== user.id) return res.status(403).json({ success: false, message: 'Only the group leader can change preferences.' });
  const allowed = HOSTELS.filter(h => h.gender === group.gender).map(h => h.id);
  const prefs = Array.isArray(req.body && req.body.preferences) ? req.body.preferences : [];
  if (!prefs.length || prefs.some(p => !allowed.includes(p)) || new Set(prefs).size !== prefs.length) {
    return res.status(400).json({ success: false, message: 'Invalid hostel preferences.' });
  }
  q.run('UPDATE allotment_groups SET preferences = ? WHERE id = ?', JSON.stringify(prefs), group.id);
  res.json({ success: true, message: 'Hostel preferences saved.', group: publicGroup(getGroupSummary(group.id), user.id) });
});

app.get('/api/admin/allotment', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const round = roundState();
  const groups = groupSummaries();
  const groupById = new Map(groups.map(g => [g.id, g]));
  const memberNames = new Map();
  q.all(`SELECT gm.group_id, u.name FROM group_members gm JOIN users u ON u.id = gm.user_id ORDER BY gm.joined_at, u.id`).forEach(r => {
    if (!memberNames.has(r.group_id)) memberNames.set(r.group_id, []);
    memberNames.get(r.group_id).push(r.name);
  });
  const mapGroup = id => {
    const g = groupById.get(id);
    return g ? { id: g.id, name: g.name, gender: g.gender, size: g.size, members: memberNames.get(id) || [] } : null;
  };
  const rows = q.all('SELECT * FROM allotment_results ORDER BY rank').map(r => ({ ...r }));
  const allotted = rows.filter(r => r.room_id);
  const unallotted = rows.filter(r => !r.room_id);
  const seats = q.all('SELECT group_id, room_id FROM allotment_assignments');
  const roomsByGroup = new Map();
  seats.forEach(a => {
    if (!roomsByGroup.has(a.group_id)) roomsByGroup.set(a.group_id, []);
    const list = roomsByGroup.get(a.group_id);
    if (!list.includes(a.room_id)) list.push(a.room_id);
  });
  const usedRooms = new Set(seats.map(a => a.room_id));
  const occupancy = HOSTELS.map(h => {
    return {
      ...hostelSummary(h),
      filled: seats.filter(a => a.room_id.startsWith(`${h.id}-`)).length,
      rooms_used: ROOMS.filter(r => r.hostel_id === h.id && usedRooms.has(r.id)).length,
      rooms_total: ROOMS.filter(r => r.hostel_id === h.id).length
    };
  });
  const students = q.get("SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND gender IS NOT NULL").n;
  const grouped = q.get('SELECT COUNT(*) AS n FROM group_members').n;

  res.json({
    success: true,
    status: round.status,
    run_at: round.run_at,
    published_at: round.published_at,
    stats: {
      students,
      grouped,
      ungrouped: students - grouped,
      groups: groups.length,
      beds: occupancy.reduce((sum, h) => sum + h.beds, 0),
      allotted_students: occupancy.reduce((sum, h) => sum + h.filled, 0),
      unallotted_groups: unallotted.length
    },
    occupancy,
    results: allotted.map(r => ({ group_id: r.group_id, rank: r.rank, avg_cgpa: r.avg_cgpa, room_id: r.room_id, pref_rank: r.pref_rank, note: r.note || '', group: mapGroup(r.group_id), room: describeRoom(r.room_id), rooms: (roomsByGroup.get(r.group_id) || [r.room_id]).map(describeRoom) })),
    unallotted: unallotted.map(r => ({ group_id: r.group_id, rank: r.rank, avg_cgpa: r.avg_cgpa, reason: r.reason, group: mapGroup(r.group_id) })),
    groups: groups.map(g => ({ id: g.id, name: g.name, gender: g.gender, size: g.size, avg_cgpa: g.avg_cgpa, preferences: g.preferences.map(hostelName), created_at: g.created_at }))
  });
});

app.post('/api/admin/allotment/run', (req, res) => {
  if (!requireAdmin(req, res)) return;
  if (roundState().status === 'PUBLISHED') return res.status(400).json({ success: false, message: 'Results are already published. Reset the round first.' });
  const { allotted, unallotted, split } = runAllotment();
  res.json({ success: true, message: `Allotment complete: ${allotted} groups allotted${split ? ` (${split} split across rooms)` : ''}, ${unallotted} without a room. Review and publish.` });
});

app.post('/api/admin/allotment/publish', (req, res) => {
  if (!requireAdmin(req, res)) return;
  if (roundState().status !== 'ALLOTTED') return res.status(400).json({ success: false, message: 'Run the allotment before publishing.' });
  transaction(() => {
    q.run('DELETE FROM allotment_previous');
    const savePrev = sql.prepare('INSERT INTO allotment_previous (user_id, hostel_block, room_number) VALUES (?, ?, ?)');
    const setRoom = sql.prepare('UPDATE users SET hostel_block = ?, room_number = ? WHERE id = ?');
    q.all(`SELECT a.user_id, a.room_id, u.hostel_block, u.room_number FROM allotment_assignments a JOIN users u ON u.id = a.user_id`).forEach(a => {
      const room = describeRoom(a.room_id);
      savePrev.run(a.user_id, a.hostel_block, a.room_number);
      setRoom.run(room.hostel, room.number, a.user_id);
    });
    q.run("UPDATE allotment_round SET status = 'PUBLISHED', published_at = ? WHERE id = 1", new Date().toISOString());
  });
  res.json({ success: true, message: 'Results published. Students can now see their rooms.' });
});

app.post('/api/admin/allotment/reset', (req, res) => {
  if (!requireAdmin(req, res)) return;
  transaction(() => {
    q.run(`UPDATE users SET
      hostel_block = (SELECT p.hostel_block FROM allotment_previous p WHERE p.user_id = users.id),
      room_number = (SELECT p.room_number FROM allotment_previous p WHERE p.user_id = users.id)
      WHERE id IN (SELECT user_id FROM allotment_previous)`);
    q.run('DELETE FROM allotment_previous');
    q.run('DELETE FROM allotment_assignments');
    q.run('DELETE FROM allotment_results');
    q.run("UPDATE allotment_round SET status = 'OPEN', run_at = NULL, published_at = NULL WHERE id = 1");
  });
  res.json({ success: true, message: 'Allotment reset. Group formation is open again.' });
});

app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API route not found.' }));

// Serve frontend static files and fallback to index.html for SPA routes
app.use(express.static(path.join(__dirname, '../frontend')));
app.use((req, res, next) => {
  if (!req.path.startsWith('/api') && req.method === 'GET') {
    return res.sendFile(path.join(__dirname, '../frontend/index.html'));
  }
  next();
});

app.use((err, req, res, next) => {
  console.error(err);
  const badJson = err.type === 'entity.parse.failed';
  res.status(badJson ? 400 : 500).json({ success: false, message: badJson ? 'Invalid JSON in request body.' : 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
