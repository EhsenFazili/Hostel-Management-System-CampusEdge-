// code/backend/server.js
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');
const mongoose = require('mongoose');
const { createSignedQr, decodeMovementQr } = require('./qr');
const { normalizeEnum, isValidDateOnly } = require('./validation');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

let databaseReady;

function validateProductionConfig() {
  if (process.env.NODE_ENV !== 'production') return;
  const required = {
    MONGODB_URI: process.env.MONGODB_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    QR_HMAC_SECRET: process.env.QR_HMAC_SECRET,
    DEMO_STUDENT_PASSWORD: process.env.DEMO_STUDENT_PASSWORD,
    DEMO_WARDEN_PASSWORD: process.env.DEMO_WARDEN_PASSWORD,
    DEMO_GUARD_PASSWORD: process.env.DEMO_GUARD_PASSWORD
  };
  const missing = Object.entries(required).filter(([, value]) => !value || value.length < 16).map(([name]) => name);
  if (missing.length) throw new Error(`Production configuration missing or too short (minimum 16 characters): ${missing.join(', ')}`);
}

async function initializeDatabase() {
  validateProductionConfig();
  if (!databaseReady) {
    databaseReady = (async () => {
      const where = MONGODB_URI.includes('mongodb+srv://') ? 'MongoDB Atlas' : MONGODB_URI.replace(/\/\/[^@]*@/, '//***@');
      console.log(`Connecting to ${where} (database "${MONGODB_DB}") ...`);
      if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(MONGODB_URI, { dbName: MONGODB_DB, serverSelectionTimeoutMS: 10000 });
      }
      await Promise.all(ALL_MODELS.map(model => model.init()));
      await seedDatabase();
      await roundState();
      await removeKnownDemoArtifacts();
      await ensureGuard();
      console.log('MongoDB connected and initialized.');
    })().catch(error => {
      databaseReady = null;
      throw error;
    });
  }
  await databaseReady;
}

app.use('/api', async (req, res, next) => {
  try {
    await initializeDatabase();
    next();
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    res.status(503).json({ success: false, message: 'The database is temporarily unavailable. Please try again shortly.' });
  }
});

const JWT_SECRET = process.env.JWT_SECRET || 'campusedge_secret_key_2026';
const QR_SECRET = process.env.QR_HMAC_SECRET || 'campusedge_qr_hmac_secret_8832';
const DEMO_STUDENT_PASSWORD = process.env.DEMO_STUDENT_PASSWORD || 'student123';
const DEMO_WARDEN_PASSWORD = process.env.DEMO_WARDEN_PASSWORD || 'admin123';
const DEMO_GUARD_PASSWORD = process.env.DEMO_GUARD_PASSWORD || 'guard123';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campusedge';
const MONGODB_DB = process.env.MONGODB_DB || 'campusedge';
const CURRENT_SEMESTER = 'Autumn 2026';
const CURFEW_MINUTES = 20 * 60 + 30;

const MESSES = [{ id: 'AGIRA', name: 'Sodexo Agira Mess' }];

const MESS_ITEMS = [
  { id: 1, item_name: 'Standard Breakfast Thali (Paratha, Tea, Omelette)', category: 'Breakfast', points_cost: 30.00, is_available: true, description: 'Fresh morning breakfast' },
  { id: 2, item_name: 'Lunch Regular Thali (Roti, Rice, Dal, Sabzi, Curd)', category: 'Lunch', points_cost: 50.00, is_available: true, description: 'Complete lunch thali' },
  { id: 3, item_name: 'Evening Tea & Snacks (Samosa / Puff + Milk Tea)', category: 'Snacks', points_cost: 25.00, is_available: true, description: 'Hot evening refreshments' },
  { id: 4, item_name: 'Special Dinner Thali (Paneer Butter Masala, Naan, Sweet)', category: 'Dinner', points_cost: 60.00, is_available: true, description: 'Deluxe dinner meal' }
];

const WEEKLY_MENU = {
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
};

const MEAL_WINDOWS = {
  breakfast: { start: 7 * 60, end: 9 * 60, label: '7:00 AM - 9:00 AM' },
  lunch: { start: 12 * 60, end: 15 * 60, label: '12:00 PM - 3:00 PM' },
  dinner: { start: 19 * 60, end: 21 * 60, label: '7:00 PM - 9:00 PM' }
};
const MEAL_PRICES = { breakfast: 30, regular: 50, special: 75 };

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

const RATING_CATEGORIES = [
  { key: 'cleanliness', label: 'Cleanliness' },
  { key: 'ventilation', label: 'Ventilation & Light' },
  { key: 'furniture', label: 'Furniture' },
  { key: 'noise', label: 'Quietness' }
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

function getIstNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const weekdays = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    day: weekdays[value.weekday], minutes: Number(value.hour) * 60 + Number(value.minute),
    date: `${value.year}-${value.month}-${value.day}`
  };
}

function istDateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const fields = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

function istMinutesOf(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 0;
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const fields = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return Number(fields.hour) * 60 + Number(fields.minute);
}

function movementLateStatus(type, scannedAt) {
  const lateMinutes = type === 'ENTRY' ? Math.max(0, istMinutesOf(scannedAt) - CURFEW_MINUTES) : 0;
  return { is_late: lateMinutes > 0, late_minutes: lateMinutes };
}

function istLocalDateTimeToIso(value) {
  if (!value) return null;
  if (/(?:Z|[+-]\d\d:\d\d)$/i.test(value)) {
    const instant = new Date(value);
    return Number.isNaN(instant.getTime()) ? null : instant.toISOString();
  }
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute)) - 330 * 60000).toISOString();
}

function getCurrentMeal(minutes) {
  return Object.keys(MEAL_WINDOWS).find(m => minutes >= MEAL_WINDOWS[m].start && minutes < MEAL_WINDOWS[m].end) || null;
}

function getMealPrice(day, meal) {
  if (meal === 'breakfast') return MEAL_PRICES.breakfast;
  return WEEKLY_MENU[day][meal].is_special ? MEAL_PRICES.special : MEAL_PRICES.regular;
}

function signMessQr(messId) {
  return crypto.createHmac('sha256', QR_SECRET).update(`MESS:${messId}`).digest('hex');
}

function formatIstTime(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
}

function nowIso() {
  return new Date().toISOString();
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function isAdmin(user) {
  return user && user.role === 'admin';
}

function isGuard(user) {
  return user && (user.role === 'guard' || user.role === 'admin');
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

function seededRandom(seed) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const { Schema, model } = mongoose;
const opts = { versionKey: false };

const Counter = model('Counter', new Schema({ _id: String, seq: { type: Number, default: 0 } }, opts));

const User = model('User', new Schema({
  id: { type: Number, required: true, unique: true },
  roll_no: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password_hash: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin', 'guard'], default: 'student' },
  gender: { type: String, enum: ['M', 'F'] },
  cgpa: { type: Number, min: 0, max: 10, default: null },
  hostel_block: { type: String, default: 'Not Allotted' },
  room_number: { type: String, default: '-' },
  last_movement_scan_at: { type: String, default: null, select: false },
  phone: { type: String, default: null },
  guardian_name: { type: String, default: null },
  guardian_phone: { type: String, default: null },
  address: { type: String, default: null },
  course: { type: String, default: null },
  year: { type: String, default: null },
  created_at: { type: String, default: nowIso }
}, opts));

const Group = model('Group', new Schema({
  id: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  leader_id: { type: Number, required: true },
  gender: { type: String, enum: ['M', 'F'], required: true },
  invite_code: { type: String, required: true, unique: true },
  preferences: { type: [String], default: [] },
  created_at: { type: String, default: nowIso }
}, opts));

const GroupMember = model('GroupMember', new Schema({
  group_id: { type: Number, required: true, index: true },
  user_id: { type: Number, required: true, unique: true },
  joined_at: { type: String, default: nowIso }
}, opts));

const AllotmentRound = model('AllotmentRound', new Schema({
  _id: { type: String, default: 'current' },
  status: { type: String, enum: ['OPEN', 'ALLOTTED', 'PUBLISHED'], default: 'OPEN' },
  run_at: { type: String, default: null },
  published_at: { type: String, default: null }
}, opts));

const AllotmentResult = model('AllotmentResult', new Schema({
  group_id: { type: Number, required: true, unique: true },
  rank: Number,
  avg_cgpa: Number,
  room_id: { type: String, default: null },
  pref_rank: { type: Number, default: null },
  note: { type: String, default: null },
  reason: { type: String, default: null }
}, opts));

const AllotmentAssignment = model('AllotmentAssignment', new Schema({
  user_id: { type: Number, required: true, unique: true },
  group_id: { type: Number, required: true },
  room_id: { type: String, required: true }
}, opts));

const AllotmentPrevious = model('AllotmentPrevious', new Schema({
  user_id: { type: Number, required: true, unique: true },
  hostel_block: String,
  room_number: String
}, opts));

const GatePass = model('GatePass', new Schema({
  id: { type: Number, required: true, unique: true },
  student_id: { type: Number, required: true, index: true },
  roll_no: String,
  student_name: String,
  hostel_block: String,
  room_number: String,
  destination: String,
  reason: String,
  leave_at: String,
  return_by: String,
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED', 'EXPIRED'], default: 'PENDING' },
  reject_reason: { type: String, default: null },
  created_at: { type: String, default: nowIso },
  reviewed_at: { type: String, default: null },
  reviewed_by: { type: String, default: null }
}, opts));

const Movement = model('Movement', new Schema({
  id: { type: Number, required: true, unique: true },
  student_id: { type: Number, required: true, index: true },
  roll_no: String,
  student_name: String,
  hostel_block: String,
  room_number: String,
  movement_type: { type: String, enum: ['ENTRY', 'EXIT'] },
  gate_location: String,
  scanned_at: { type: String, default: nowIso },
  scanned_by_guard: String,
  is_late: { type: Boolean, default: false },
  late_minutes: { type: Number, default: 0 },
  qr_token_id: String,
  notes: String
}, opts));

const MessWallet = model('MessWallet', new Schema({
  id: { type: Number, required: true, unique: true },
  student_id: { type: Number, required: true, unique: true },
  total_semester_fee: { type: Number, default: 20000 },
  min_required_deposit: { type: Number, default: 10000 },
  total_recharged: { type: Number, default: 0 },
  current_points: { type: Number, default: 0 },
  is_activated: { type: Boolean, default: false },
  updated_at: { type: String, default: nowIso }
}, opts));

const MessRecharge = model('MessRecharge', new Schema({
  id: { type: Number, required: true, unique: true },
  wallet_id: Number,
  student_id: { type: Number, index: true },
  amount_paid: Number,
  points_credited: Number,
  payment_method: String,
  transaction_ref: String,
  recharged_at: { type: String, default: nowIso }
}, opts));

const messTxnSchema = new Schema({
  id: { type: Number, required: true, unique: true },
  wallet_id: Number,
  student_id: { type: Number, required: true },
  item_id: { type: Number, default: null },
  item_name: String,
  items: String,
  meal: { type: String, required: true },
  meal_date: { type: String, required: true },
  mess_id: String,
  mess_name: String,
  points_deducted: Number,
  balance_after: { type: Number, default: null },
  scanned_at: { type: String, default: nowIso },
  qr_token_id: String
}, opts);
messTxnSchema.index({ student_id: 1, meal_date: 1, meal: 1 }, { unique: true });
const MessTransaction = model('MessTransaction', messTxnSchema);

const VisitorPass = model('VisitorPass', new Schema({
  id: { type: Number, required: true, unique: true },
  student_id: { type: Number, index: true },
  roll_no: String,
  visitor_name: String,
  visitor_roll: String,
  target_hostel: String,
  target_room: String,
  visit_date: String,
  purpose: String,
  status: String
}, opts));

const VacationLeave = model('VacationLeave', new Schema({
  id: { type: Number, required: true, unique: true },
  student_id: { type: Number, index: true },
  roll_no: String,
  reason: String,
  destination: String,
  start_date: String,
  return_date: String,
  parent_phone: String,
  status: String
}, opts));

const Complaint = model('Complaint', new Schema({
  id: { type: Number, required: true, unique: true },
  student_id: { type: Number, index: true },
  roll_no: String,
  category: String,
  title: String,
  description: String,
  status: { type: String, default: 'submitted' },
  created_at: { type: String, default: nowIso },
  updated_at: { type: String, default: nowIso },
  reviewed_by: { type: String, default: null }
}, opts));

const Notice = model('Notice', new Schema({
  id: { type: Number, required: true, unique: true },
  title: String,
  category: String,
  date: String,
  content: String,
  posted_by: String,
  is_important: { type: Boolean, default: false }
}, opts));

const Bill = model('Bill', new Schema({
  id: { type: String, required: true, unique: true },
  student_id: { type: Number, required: true, index: true },
  title: String,
  amount: Number,
  due_date: String,
  status: { type: String, enum: ['PAID', 'UNPAID'], default: 'UNPAID' },
  receipt_no: { type: String, default: null },
  paid_at: { type: String, default: null }
}, opts));

const Holiday = model('Holiday', new Schema({
  date: String,
  event: String,
  type: String
}, opts));

const ratingSchema = new Schema({
  id: { type: Number, required: true, unique: true },
  room_id: { type: String, required: true, index: true },
  hostel_id: { type: String, required: true, index: true },
  user_id: { type: Number, required: true },
  user_name: String,
  cleanliness: { type: Number, min: 1, max: 5, required: true },
  ventilation: { type: Number, min: 1, max: 5, required: true },
  furniture: { type: Number, min: 1, max: 5, required: true },
  noise: { type: Number, min: 1, max: 5, required: true },
  overall: Number,
  comment: { type: String, default: '' },
  semester: String,
  created_at: { type: String, default: nowIso },
  updated_at: { type: String, default: nowIso }
}, opts);
ratingSchema.index({ room_id: 1, user_id: 1 }, { unique: true });
const RoomRating = model('RoomRating', ratingSchema);

const ALL_MODELS = [Counter, User, Group, GroupMember, AllotmentRound, AllotmentResult, AllotmentAssignment, AllotmentPrevious, GatePass, Movement, MessWallet, MessRecharge, MessTransaction, VisitorPass, VacationLeave, Complaint, Notice, Bill, Holiday, RoomRating];

function clean(doc) {
  if (!doc) return null;
  const { _id, __v, password_hash, ...rest } = doc;
  return rest;
}

const cleanAll = docs => docs.map(clean);

async function nextId(name, count = 1) {
  const counter = await Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: count } }, { upsert: true, returnDocument: 'after' }).lean();
  return counter.seq - count + 1;
}

async function getUser(id) {
  const user = clean(await User.findOne({ id }).lean());
  if (!user || user.role !== 'student') return user;
  const round = await AllotmentRound.findOne({ _id: 'current' }).lean();
  const assignment = round?.status === 'PUBLISHED' ? await AllotmentAssignment.findOne({ user_id: user.id }).lean() : null;
  const room = assignment ? describeRoom(assignment.room_id) : null;
  const hostel = room && HOSTELS.find(h => h.id === room.hostel_id);
  if (room && hostel?.gender === user.gender) {
    user.hostel_block = room.hostel;
    user.room_number = room.number;
  } else {
    user.hostel_block = 'Not Allotted';
    user.room_number = '-';
  }
  return user;
}

async function removeKnownDemoArtifacts() {
  // This single group was explicitly identified as accidental demo data.
  await User.updateOne({ email: 'warden@campusedge.edu', role: 'admin', hostel_block: /^Hostel J$/ }, { $set: { hostel_block: 'Warden Office', room_number: 'Office' } });
  const group = await Group.findOne({ id: 69, name: /^Yolo svd$/i }).lean();
  if (group) {
    const members = await GroupMember.find({ group_id: group.id }).lean();
    const userIds = members.map(member => member.user_id);
    await Promise.all([
      GroupMember.deleteMany({ group_id: group.id }), AllotmentAssignment.deleteMany({ group_id: group.id }),
      AllotmentResult.deleteOne({ group_id: group.id }), Group.deleteOne({ id: group.id }),
      ...(userIds.length ? [AllotmentAssignment.deleteMany({ user_id: { $in: userIds } }), AllotmentPrevious.deleteMany({ user_id: { $in: userIds } })] : [])
    ]);
    console.log('Removed the known accidental demo allotment group #69.');
  }
  const groups = await Group.find({}).lean();
  const memberships = await GroupMember.find({}).lean();
  const memberIds = [...new Set(memberships.map(member => member.user_id))];
  const students = memberIds.length ? await User.find({ id: { $in: memberIds } }, { id: 1, role: 1, gender: 1 }).lean() : [];
  const usersById = new Map(students.map(student => [student.id, student]));
  const membersByGroup = new Map();
  memberships.forEach(member => {
    if (!membersByGroup.has(member.group_id)) membersByGroup.set(member.group_id, []);
    membersByGroup.get(member.group_id).push(member);
  });
  const invalidMemberships = [];
  const emptyGroups = [];
  const leaderFixes = [];
  for (const row of groups) {
    const rows = membersByGroup.get(row.id) || [];
    const valid = rows.filter(member => usersById.get(member.user_id)?.role === 'student' && usersById.get(member.user_id)?.gender === row.gender);
    invalidMemberships.push(...rows.filter(member => !valid.includes(member)));
    if (!valid.length) emptyGroups.push(row.id);
    else if (!valid.some(member => member.user_id === row.leader_id)) leaderFixes.push({ updateOne: { filter: { id: row.id }, update: { $set: { leader_id: valid[0].user_id } } } });
  }
  if (invalidMemberships.length) await GroupMember.deleteMany({ $or: invalidMemberships.map(member => ({ group_id: member.group_id, user_id: member.user_id })) });
  if (emptyGroups.length) await Promise.all([
    Group.deleteMany({ id: { $in: emptyGroups } }),
    AllotmentResult.deleteMany({ group_id: { $in: emptyGroups } }),
    AllotmentAssignment.deleteMany({ group_id: { $in: emptyGroups } })
  ]);
  if (leaderFixes.length) await Group.bulkWrite(leaderFixes);
  const demoStudent = await User.findOne({ email: 'naman@campusedge.edu', role: 'student' }).lean();
  if (demoStudent) {
    const removedPass = await GatePass.deleteOne({ student_id: demoStudent.id, id: 4, destination: /^\s*j hostel\s*$/i, reason: /^\s*to fuck\s*$/i });
    if (removedPass.deletedCount) console.log('Removed the inappropriate demo gate-pass entry #4.');
  }
  const round = await AllotmentRound.findOne({ _id: 'current' }).lean();
  if (demoStudent && round?.status === 'OPEN' && !(await GroupMember.exists({ user_id: demoStudent.id }))) {
    const id = await nextId('groups');
    const invite_code = await uniqueInviteCode();
    const created_at = nowIso();
    const preferences = HOSTELS.filter(hostel => hostel.gender === demoStudent.gender).map(hostel => hostel.id);
    await Group.create({ id, name: `${demoStudent.name} · ${demoStudent.roll_no}`, leader_id: demoStudent.id, gender: demoStudent.gender, invite_code, preferences, created_at });
    await GroupMember.create({ group_id: id, user_id: demoStudent.id, joined_at: created_at });
  }
  if ((await AllotmentRound.findOne({ _id: 'current', status: 'PUBLISHED' }).lean())) {
    const assignments = await AllotmentAssignment.find({}).lean();
    const ids = [...new Set(assignments.map(assignment => assignment.user_id))];
    const students = await User.find({ id: { $in: ids } }, { id: 1, gender: 1, role: 1 }).lean();
    const byId = new Map(students.map(student => [student.id, student]));
    const invalid = assignments.filter(assignment => {
      const room = describeRoom(assignment.room_id);
      const hostel = room && HOSTELS.find(h => h.id === room.hostel_id);
      const student = byId.get(assignment.user_id);
      return student?.role !== 'student' || !hostel || hostel.gender !== student?.gender;
    }).map(assignment => assignment.user_id);
    if (invalid.length) await AllotmentAssignment.deleteMany({ user_id: { $in: invalid } });
  }
}

async function ensureDemoStudentPublishedRoom(demoStudent) {
  if (!demoStudent || demoStudent.email !== 'naman@campusedge.edu' || demoStudent.role !== 'student') return;
  if ((await roundState()).status !== 'PUBLISHED') return;

  const existingAssignment = await AllotmentAssignment.findOne({ user_id: demoStudent.id }).lean();
  const existingRoom = existingAssignment && describeRoom(existingAssignment.room_id);
  const existingHostel = existingRoom && HOSTELS.find(hostel => hostel.id === existingRoom.hostel_id);
  if (existingRoom && existingHostel?.gender === demoStudent.gender) {
    await User.updateOne({ id: demoStudent.id }, { $set: { hostel_block: existingRoom.hostel, room_number: existingRoom.number } });
    await Promise.all([
      Movement.updateMany({ student_id: demoStudent.id }, { $set: { hostel_block: existingRoom.hostel, room_number: existingRoom.number } }),
      GatePass.updateMany({ student_id: demoStudent.id }, { $set: { hostel_block: existingRoom.hostel, room_number: existingRoom.number } })
    ]);
    return;
  }

  const member = await GroupMember.findOne({ user_id: demoStudent.id }).lean();
  let group = member ? await getGroupSummary(member.group_id) : null;
  if (group && group.member_ids.length !== 1) return;
  if (member && !group) await GroupMember.deleteOne({ user_id: demoStudent.id });

  const occupiedRoomIds = new Set(await AllotmentAssignment.distinct('room_id', { user_id: { $ne: demoStudent.id } }));
  const preferences = HOSTELS.filter(hostel => hostel.gender === demoStudent.gender).map(hostel => hostel.id);
  let room = null;
  for (const hostelId of preferences) {
    const freeRooms = ROOMS.filter(candidate => candidate.hostel_id === hostelId && !occupiedRoomIds.has(candidate.id));
    room = freeRooms.find(candidate => candidate.capacity === 1)
      || freeRooms.filter(candidate => candidate.capacity > 1).sort((a, b) => a.capacity - b.capacity || a.number.localeCompare(b.number, undefined, { numeric: true }))[0]
      || null;
    if (room) break;
  }
  if (!room) return;

  if (!group) {
    const id = await nextId('groups');
    const invite_code = await uniqueInviteCode();
    const created_at = nowIso();
    await Group.create({ id, name: `${demoStudent.name} · ${demoStudent.roll_no}`, leader_id: demoStudent.id, gender: demoStudent.gender, invite_code, preferences, created_at });
    try {
      await GroupMember.create({ group_id: id, user_id: demoStudent.id, joined_at: created_at });
    } catch (error) {
      await Group.deleteOne({ id });
      if (error.code !== 11000) throw error;
      group = await findUserGroup(demoStudent.id);
      if (!group || group.member_ids.length !== 1) return;
    }
    if (!group) group = await getGroupSummary(id);
  }

  if (!group) return;
  const previousResult = await AllotmentResult.findOne({ group_id: group.id }).lean();
  const highestRank = await AllotmentResult.findOne({}).sort({ rank: -1 }).lean();
  const hostel = HOSTELS.find(item => item.id === room.hostel_id);
  await AllotmentPrevious.updateOne(
    { user_id: demoStudent.id },
    { $setOnInsert: { user_id: demoStudent.id, hostel_block: demoStudent.hostel_block, room_number: demoStudent.room_number } },
    { upsert: true }
  );
  await AllotmentAssignment.updateOne({ user_id: demoStudent.id }, { $set: { group_id: group.id, room_id: room.id } }, { upsert: true });
  await AllotmentResult.updateOne({ group_id: group.id }, { $set: {
    group_id: group.id,
    rank: previousResult?.rank || (highestRank?.rank || 0) + 1,
    avg_cgpa: group.avg_cgpa,
    room_id: room.id,
    pref_rank: preferences.indexOf(room.hostel_id) + 1,
    note: 'Assigned from a free room for the demo account',
    reason: null
  } }, { upsert: true });
  await User.updateOne({ id: demoStudent.id }, { $set: { hostel_block: hostel.name, room_number: room.number } });
  await Promise.all([
    Movement.updateMany({ student_id: demoStudent.id }, { $set: { hostel_block: hostel.name, room_number: room.number } }),
    GatePass.updateMany({ student_id: demoStudent.id }, { $set: { hostel_block: hostel.name, room_number: room.number } })
  ]);
}

function newInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[crypto.randomInt(chars.length)]).join('');
}

async function uniqueInviteCode() {
  let code;
  do { code = newInviteCode(); } while (await Group.exists({ invite_code: code }));
  return code;
}

async function createStudentBill(user) {
  await Bill.create({
    id: `BILL-${user.id}-${CURRENT_SEMESTER.replace(/\s+/g, '').toUpperCase()}`,
    student_id: user.id,
    title: `Semester Accommodation Fee (${CURRENT_SEMESTER})`,
    amount: 35000,
    due_date: 'Dec 15, 2026',
    status: 'UNPAID'
  });
}

async function seedDatabase() {
  if (await User.countDocuments({}) > 0) return false;
  console.log('Empty database: creating demo data ...');
  const rand = seededRandom(2026);
  const pick = arr => arr[Math.floor(rand() * arr.length)];
  const boys = ['Aarav', 'Arjun', 'Kabir', 'Rohan', 'Vihaan', 'Ishaan', 'Aditya', 'Karan', 'Manav', 'Dhruv', 'Harsh', 'Yash', 'Siddharth', 'Kunal', 'Pranav', 'Rahul', 'Gurpreet', 'Jaskaran', 'Armaan', 'Nikhil'];
  const girls = ['Ananya', 'Diya', 'Ishita', 'Kavya', 'Meera', 'Riya', 'Saanvi', 'Tanya', 'Simran', 'Jasleen', 'Aditi', 'Nisha', 'Pooja', 'Sneha', 'Harleen', 'Muskan', 'Navya', 'Prisha', 'Khushi', 'Avneet'];
  const surnames = ['Sharma', 'Verma', 'Singh', 'Gupta', 'Kohli', 'Bansal', 'Mehta', 'Arora', 'Malhotra', 'Chopra', 'Sethi', 'Gill', 'Sandhu', 'Jain', 'Kapoor', 'Bhatia', 'Saini', 'Grewal', 'Dhillon', 'Khanna'];
  const groupNames = ['Night Owls', 'Code Crew', 'Chai Squad', 'Backbenchers', 'The Debuggers', 'Hostel Hustlers', 'Midnight Maggi', 'Room Raiders', 'Lab Rats', 'Exam Warriors', 'Byte Club', 'Wi-Fi Hunters', 'Canteen Kings', 'Quiet Corner', 'Study Buddies'];
  const demoHash = hashPassword(DEMO_STUDENT_PASSWORD);

  const firstId = await nextId('users', 203);
  const users = [
    { id: firstId, roll_no: '1024170407', name: 'Naman Bansal', email: 'naman@campusedge.edu', password_hash: demoHash, role: 'student', gender: 'M', cgpa: 8.62, hostel_block: 'Not Allotted', room_number: '-', phone: '+91 8427338684', guardian_name: 'Deepak Bansal', guardian_phone: '+91 9812345678', address: 'Budhlada, Mansa, Punjab', course: 'B.Tech Computer Science & Engineering', year: '3rd Year (Semester 5)' },
    { id: firstId + 1, roll_no: 'WARDEN01', name: 'Hostel Warden', email: 'warden@campusedge.edu', password_hash: hashPassword(DEMO_WARDEN_PASSWORD), role: 'admin', hostel_block: 'Warden Office', room_number: 'Office', phone: '+91 9876500000' },
    { id: firstId + 2, roll_no: 'GUARD01', name: 'Guard Rajesh Singh', email: 'guard@campusedge.edu', password_hash: hashPassword(DEMO_GUARD_PASSWORD), role: 'guard', gender: 'M', hostel_block: 'Main Gate 1', room_number: 'Security Post', phone: '+91 9876543210', address: 'Main Security Gate, TIET' }
  ];
  const students = [];
  for (let i = 0; i < 200; i++) {
    const gender = i < 110 ? 'M' : 'F';
    const first = pick(gender === 'M' ? boys : girls);
    const last = pick(surnames);
    const roll = String(1024171000 + i);
    const student = {
      id: firstId + 3 + i, roll_no: roll, name: `${first} ${last}`, email: `${first.toLowerCase()}.${roll.slice(-4)}@campusedge.edu`,
      password_hash: demoHash, role: 'student', gender, cgpa: round2(5.5 + rand() * 4.4),
      course: 'B.Tech Computer Science & Engineering', year: '2nd Year (Semester 3)'
    };
    students.push(student);
    users.push(student);
  }
  await User.insertMany(users);
  const naman = users[0];

  const groups = [];
  const members = [];
  const usedCodes = new Set();
  let created = Date.now() - 86400000 * 7;
  const namanInvite = await uniqueInviteCode();
  groups.push({ id: 1, name: 'Naman Bansal · 1024170407', leader_id: naman.id, gender: 'M', invite_code: namanInvite, preferences: ['A', 'B'], created_at: new Date(created).toISOString() });
  members.push({ group_id: 1, user_id: naman.id, joined_at: new Date(created).toISOString() });
  usedCodes.add(namanInvite);
  ['M', 'F'].forEach(gender => {
    const pool = students.filter(s => s.gender === gender).sort(() => rand() - 0.5);
    const hostelIds = HOSTELS.filter(h => h.gender === gender).map(h => h.id);
    while (pool.length) {
      const r = rand();
      const size = r < 0.08 ? 0 : r < 0.18 ? 1 : r < 0.38 ? 2 : r < 0.58 ? 3 : 4;
      if (size === 0) { pool.shift(); continue; }
      const picked = pool.splice(0, size);
      created += Math.floor(rand() * 3600000);
      const at = new Date(created).toISOString();
      const id = groups.length + 1;
      let code = newInviteCode();
      while (usedCodes.has(code)) code = newInviteCode();
      usedCodes.add(code);
      groups.push({ id, name: `${pick(groupNames)} ${id}`, leader_id: picked[0].id, gender, invite_code: code, preferences: rand() < 0.5 ? hostelIds : [...hostelIds].reverse(), created_at: at });
      picked.forEach(m => members.push({ group_id: id, user_id: m.id, joined_at: at }));
    }
  });
  await nextId('groups', groups.length);
  await Group.insertMany(groups);
  await GroupMember.insertMany(members);
  await AllotmentRound.updateOne({ _id: 'current' }, { $setOnInsert: { status: 'OPEN' } }, { upsert: true });

  const ago = ms => new Date(Date.now() - ms).toISOString();
  await nextId('movements', 2);
  const sampleExitAt = new Date(Date.now() - 20 * 60000).toISOString();
  const sampleEntryAt = new Date(Date.now() - 10 * 60000).toISOString();
  const exitStatus = movementLateStatus('EXIT', sampleExitAt);
  const entryStatus = movementLateStatus('ENTRY', sampleEntryAt);
  await Movement.insertMany([
    { id: 1, student_id: naman.id, roll_no: naman.roll_no, student_name: naman.name, hostel_block: naman.hostel_block, room_number: naman.room_number, movement_type: 'EXIT', gate_location: 'Main Gate 1', scanned_at: sampleExitAt, scanned_by_guard: 'Guard Rajesh', ...exitStatus, qr_token_id: 'pass-init-1' },
    { id: 2, student_id: naman.id, roll_no: naman.roll_no, student_name: naman.name, hostel_block: naman.hostel_block, room_number: naman.room_number, movement_type: 'ENTRY', gate_location: 'Main Gate 1', scanned_at: sampleEntryAt, scanned_by_guard: 'Guard Suresh', ...entryStatus, qr_token_id: 'pass-init-2' }
  ]);
  await nextId('wallets', 1);
  await MessWallet.create({ id: 1, student_id: naman.id, total_recharged: 12000, current_points: 12000, is_activated: true });
  await nextId('recharges', 1);
  await MessRecharge.create({ id: 1, wallet_id: 1, student_id: naman.id, amount_paid: 12000, points_credited: 12000, payment_method: 'UPI / Online Banking', transaction_ref: 'TXN_INIT_12000_SEMESTER', recharged_at: ago(86400000 * 5) });
  await nextId('complaints', 1);
  await Complaint.create({ id: 1, student_id: naman.id, roll_no: naman.roll_no, category: 'Electricity', title: 'Study lamp socket malfunctioning', description: 'Socket near Bed 1 has no power supply.', status: 'in_progress', created_at: ago(172800000) });
  await nextId('notices', 2);
  await Notice.insertMany([
    { id: 1, title: 'Hostel Maintenance Water Supply Shutdown', category: 'Maintenance Alert', date: 'Sep 05, 2026', content: 'Water tank maintenance on Sunday 10 AM - 2 PM.', posted_by: 'Warden Office', is_important: true },
    { id: 2, title: 'Hostel Closing Time Policy (8:30 PM)', category: 'Hostel Circular', date: 'Sep 01, 2026', content: 'All residents enter before 8:30 PM.', posted_by: 'Warden Office', is_important: true }
  ]);
  await Bill.create({ id: 'BILL-2026-01', student_id: naman.id, title: 'Semester Accommodation Fee (Autumn 2026)', amount: 35000, due_date: 'Sep 15, 2026', status: 'PAID', receipt_no: 'REC-2026-88401' });
  await nextId('visitor_passes', 1);
  await VisitorPass.create({ id: 1, student_id: naman.id, roll_no: naman.roll_no, visitor_name: 'Bhavya', visitor_roll: '1024170250', target_hostel: 'Hostel C', target_room: '102', visit_date: '2026-09-04', purpose: 'Group Study', status: 'APPROVED' });
  await nextId('vacation_leaves', 1);
  await VacationLeave.create({ id: 1, student_id: naman.id, roll_no: naman.roll_no, reason: 'Diwali Vacation', destination: 'Chandigarh', start_date: '2026-10-15', return_date: '2026-10-22', parent_phone: '+91 9812345678', status: 'APPROVED' });
  await Holiday.create({ date: 'Sep 05, 2026', event: "Teachers' Day Celebration", type: 'Institute Event' });
  await nextId('gate_passes', 1);
  await GatePass.create({ id: 1, student_id: naman.id, roll_no: naman.roll_no, student_name: naman.name, hostel_block: naman.hostel_block, room_number: naman.room_number, destination: 'Patiala City', reason: 'Market visit', leave_at: '2026-10-10T16:00', return_by: '2026-10-10T20:00', status: 'APPROVED', created_at: ago(86400000 * 4), reviewed_at: ago(86400000 * 4 - 1800000), reviewed_by: 'Hostel Warden' });

  const bias = {
    A: { cleanliness: 4.3, ventilation: 3.7, furniture: 4.0, noise: 3.0 },
    B: { cleanliness: 3.4, ventilation: 4.2, furniture: 3.2, noise: 4.2 },
    C: { cleanliness: 4.4, ventilation: 3.6, furniture: 4.2, noise: 3.8 },
    D: { cleanliness: 3.6, ventilation: 4.0, furniture: 3.4, noise: 4.4 }
  };
  const goodComments = ['Spacious and well maintained.', 'Great natural light, cleaners come daily.', 'Comfortable beds and good storage.', 'Quiet wing, perfect for studying.', 'Loved the room, would pick it again.'];
  const okComments = ['Decent room, cupboard hinge is loose.', 'Fine overall but gets warm in the afternoon.', 'Average, Wi-Fi drops near the window.', 'Okay room, corridor gets noisy at night.', ''];
  const badComments = ['Seepage on one wall, reported twice.', 'Very noisy because of the common room next door.', 'Fan makes noise and the window does not close properly.', 'Bathroom on this floor needs more cleaning.'];
  const ratings = [];
  const raters = students.filter((s, i) => i % 10 < 7);
  const ratingFirst = await nextId('ratings', raters.length);
  raters.forEach((s, i) => {
    const hostelIds = HOSTELS.filter(h => h.gender === s.gender).map(h => h.id);
    const room = pick(ROOMS.filter(r => hostelIds.includes(r.hostel_id)));
    const b = bias[room.hostel_id];
    const score = key => Math.max(1, Math.min(5, Math.round(b[key] + (rand() - 0.5) * 2.4)));
    const scores = { cleanliness: score('cleanliness'), ventilation: score('ventilation'), furniture: score('furniture'), noise: score('noise') };
    const overall = round1((scores.cleanliness + scores.ventilation + scores.furniture + scores.noise) / 4);
    const comment = overall >= 4 ? pick(goodComments) : overall >= 3 ? pick(okComments) : pick(badComments);
    const at = ago(86400000 * (150 + Math.floor(rand() * 60)));
    ratings.push({ id: ratingFirst + i, room_id: room.id, hostel_id: room.hostel_id, user_id: s.id, user_name: s.name, ...scores, overall, comment, semester: 'Spring 2026', created_at: at, updated_at: at });
  });
  await RoomRating.insertMany(ratings);

  console.log('Demo data ready: student, warden, guard, 200 allotment students, 140 past room ratings.');
  return true;
}

async function ensureGuard() {
  if (await User.exists({ roll_no: 'GUARD01' })) return;
  await User.create({ id: await nextId('users'), roll_no: 'GUARD01', name: 'Guard Rajesh Singh', email: 'guard@campusedge.edu', password_hash: hashPassword(DEMO_GUARD_PASSWORD), role: 'guard', gender: 'M', hostel_block: 'Main Gate 1', room_number: 'Security Post', phone: '+91 9876543210', address: 'Main Security Gate, TIET' });
  console.log('Demo security guard account ensured.');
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

function roomForUser(user) {
  return ROOMS.find(r => hostelName(r.hostel_id) === user.hostel_block && r.number === user.room_number) || null;
}

async function roundState() {
  const round = await AllotmentRound.findOneAndUpdate({ _id: 'current' }, { $setOnInsert: { status: 'OPEN' } }, { upsert: true, returnDocument: 'after' }).lean();
  return { status: round.status, run_at: round.run_at || null, published_at: round.published_at || null };
}

async function groupSummaries(filter = {}) {
  const groups = await Group.find(filter).lean();
  if (!groups.length) return [];
  const members = await GroupMember.find({ group_id: { $in: groups.map(g => g.id) } }).sort({ joined_at: 1, user_id: 1 }).lean();
  const users = await User.find({ id: { $in: members.map(m => m.user_id) } }, { id: 1, cgpa: 1, gender: 1, role: 1 }).lean();
  const usersById = new Map(users.map(u => [u.id, u]));
  const byGroup = new Map();
  members.forEach(m => {
    if (!byGroup.has(m.group_id)) byGroup.set(m.group_id, []);
    byGroup.get(m.group_id).push(m.user_id);
  });
  return groups.map(g => {
    const rawIds = byGroup.get(g.id) || [];
    // Never allot a group that contains a staff account or a student from the other hostel gender.
    const ids = rawIds.filter(id => usersById.get(id)?.role === 'student' && usersById.get(id)?.gender === g.gender);
    if (ids.length !== rawIds.length) return null;
    if (!ids.length) return null;
    const avg = ids.reduce((sum, id) => sum + (usersById.get(id)?.cgpa || 0), 0) / ids.length;
    return { id: g.id, name: g.name, gender: g.gender, leader_id: g.leader_id, invite_code: g.invite_code, preferences: g.preferences, created_at: g.created_at, size: ids.length, avg_cgpa: round2(avg), member_ids: ids };
  }).filter(Boolean);
}

async function getGroupSummary(groupId) {
  return (await groupSummaries({ id: groupId }))[0] || null;
}

async function findUserGroup(userId) {
  const m = await GroupMember.findOne({ user_id: userId }).lean();
  return m ? getGroupSummary(m.group_id) : null;
}

async function groupMembers(groupId) {
  const members = await GroupMember.find({ group_id: groupId }).sort({ joined_at: 1, user_id: 1 }).lean();
  const users = await User.find({ id: { $in: members.map(m => m.user_id) } }, { id: 1, name: 1, roll_no: 1, cgpa: 1, hostel_block: 1, room_number: 1 }).lean();
  const byId = new Map(users.map(u => [u.id, u]));
  return members.map(m => byId.get(m.user_id)).filter(Boolean).map(u => ({ id: u.id, name: u.name, roll_no: u.roll_no, cgpa: u.cgpa, hostel_block: u.hostel_block, room_number: u.room_number }));
}

async function publicGroup(group, viewerId) {
  const members = await groupMembers(group.id);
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
    members: members.map(m => ({ id: m.id, name: m.name, roll_no: m.roll_no, cgpa: m.cgpa, is_leader: m.id === group.leader_id }))
  };
}

function splitRooms(freeRooms, size) {
  const rooms = [...freeRooms].sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
  const floorOf = room => room.number.slice(0, -2);
  const score = selection => {
    const floors = new Set(selection.map(floorOf));
    const nums = selection.map(room => Number(room.number)).sort((a, b) => a - b);
    const gaps = nums.slice(1).reduce((sum, n, i) => sum + Math.max(0, n - nums[i] - 1), 0);
    return floors.size * 1000 + gaps * 10 + selection.length;
  };
  for (let count = 2; count <= Math.min(size, 4); count++) {
    let best = null;
    let bestScore = Infinity;
    const choose = (start, selected, capacity) => {
      if (capacity >= size) {
        const candidateScore = score(selected);
        if (candidateScore < bestScore) { best = [...selected]; bestScore = candidateScore; }
        return;
      }
      if (selected.length === count) return;
      for (let i = start; i < rooms.length; i++) {
        if (capacity + rooms[i].capacity + (count - selected.length - 1) < size) continue;
        selected.push(rooms[i]);
        choose(i + 1, selected, capacity + rooms[i].capacity);
        selected.pop();
      }
    };
    choose(0, [], 0);
    if (best) return best;
  }
  return null;
}

async function runAllotment() {
  const taken = new Set();
  const results = [];
  const assignments = [];
  const ranked = (await groupSummaries()).sort((a, b) => b.avg_cgpa - a.avg_cgpa || a.created_at.localeCompare(b.created_at) || a.id - b.id);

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
      results.push({ group_id: group.id, rank: index + 1, avg_cgpa: group.avg_cgpa, room_id: null, pref_rank: null, note: null, reason: 'No beds left in your hostel block' });
      return;
    }

    rooms.forEach(r => taken.add(r.id));
    const prefRank = prefs.indexOf(rooms[0].hostel_id) + 1 || null;
    if (!prefRank) note = note ? `Outside preferences · ${note}` : 'Outside preferences (preferred hostels were full)';
    results.push({ group_id: group.id, rank: index + 1, avg_cgpa: group.avg_cgpa, room_id: rooms[0].id, pref_rank: prefRank, note, reason: null });

    let m = 0;
    rooms.forEach(room => {
      for (let seat = 0; seat < room.capacity && m < group.member_ids.length; seat++, m++) {
        assignments.push({ user_id: group.member_ids[m], group_id: group.id, room_id: room.id });
      }
    });
  });

  await AllotmentAssignment.deleteMany({});
  await AllotmentResult.deleteMany({});
  if (results.length) await AllotmentResult.insertMany(results);
  if (assignments.length) await AllotmentAssignment.insertMany(assignments);
  await AllotmentRound.updateOne({ _id: 'current' }, { $set: { status: 'ALLOTTED', run_at: nowIso(), published_at: null } }, { upsert: true });
  return { allotted: results.filter(r => r.room_id).length, unallotted: results.filter(r => !r.room_id).length, split: results.filter(r => r.note && r.note.includes('Split')).length };
}

function ratingSummary(list) {
  if (!list.length) return { count: 0, overall: null, categories: Object.fromEntries(RATING_CATEGORIES.map(c => [c.key, null])) };
  const avg = key => round1(list.reduce((sum, r) => sum + r[key], 0) / list.length);
  return { count: list.length, overall: avg('overall'), categories: Object.fromEntries(RATING_CATEGORIES.map(c => [c.key, avg(c.key)])) };
}

function shortName(name) {
  const parts = String(name || 'Student').trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
}

function publicReview(r) {
  return { id: r.id, room_id: r.room_id, room: describeRoom(r.room_id), name: shortName(r.user_name), overall: r.overall, cleanliness: r.cleanliness, ventilation: r.ventilation, furniture: r.furniture, noise: r.noise, comment: r.comment, semester: r.semester, created_at: r.created_at, updated_at: r.updated_at };
}

function hostelRatingSummaries(ratings) {
  return HOSTELS.map(h => {
    const list = ratings.filter(r => r.hostel_id === h.id);
    const roomTypes = Object.keys(ROOM_TYPES).map(type => {
      const ofType = list.filter(r => (ROOMS.find(x => x.id === r.room_id) || {}).type === type);
      return { type, label: ROOM_TYPES[type].label, ...ratingSummary(ofType) };
    }).filter(t => t.count > 0);
    return { id: h.id, name: h.name, gender: h.gender, ...ratingSummary(list), room_types: roomTypes };
  });
}

function generateToken(user) {
  const payload = { id: user.id, role: user.role, exp: Date.now() + 7 * 86400000 };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('hex');
  return `${body}.${signature}`;
}

async function verifyAuthToken(req) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.substring(7) : null;
  if (!token) return null;
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('hex');
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
  } catch (e) {
    return null;
  }
  if (!payload.exp || Date.now() > payload.exp) return null;
  return getUser(payload.id);
}

async function requireUser(req, res) {
  const user = await verifyAuthToken(req);
  if (!user) { res.status(401).json({ success: false, message: 'Unauthorized' }); return null; }
  return user;
}

async function requireStudent(req, res) {
  const user = await requireUser(req, res);
  if (!user) return null;
  if (user.role !== 'student' || !user.gender) { res.status(403).json({ success: false, message: 'Only students can take part in hostel allotment.' }); return null; }
  return user;
}

async function requireAdmin(req, res) {
  const user = await requireUser(req, res);
  if (!user) return null;
  if (!isAdmin(user)) { res.status(403).json({ success: false, message: 'Admin access required.' }); return null; }
  return user;
}

async function requireGuard(req, res) {
  const user = await requireUser(req, res);
  if (!user) return null;
  if (!isGuard(user)) { res.status(403).json({ success: false, message: 'Security Guard access required.' }); return null; }
  return user;
}

async function requireOpenRound(res) {
  if ((await roundState()).status !== 'OPEN') {
    res.status(400).json({ success: false, message: 'Group changes are locked because the allotment has already been run.' });
    return false;
  }
  return true;
}

function getRequestOrigin(req) {
  const host = req.headers.host || 'localhost:5000';
  const forwardedProtocol = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  const protocol = process.env.VERCEL ? 'https' : (forwardedProtocol === 'https' ? 'https' : (req.protocol || 'http'));
  return `${protocol}://${host}`;
}

async function lastMovementsByStudent() {
  const studentIds = await User.distinct('id', { role: 'student' });
  const all = await Movement.find({ student_id: { $in: studentIds } }).sort({ id: 1 }).lean();
  const last = new Map();
  all.forEach(m => last.set(m.roll_no, m));
  return { all, last };
}

function decorateMovement(movement) {
  return { ...movement, ...movementLateStatus(movement.movement_type, movement.scanned_at) };
}

async function expirePastGatePasses() {
  const pending = await GatePass.find({ status: 'PENDING' }).lean();
  const now = Date.now();
  const expiredIds = pending.filter(pass => {
    const parsed = istLocalDateTimeToIso(pass.leave_at);
    return parsed && new Date(parsed).getTime() < now;
  }).map(pass => pass.id);
  if (expiredIds.length) await GatePass.updateMany({ id: { $in: expiredIds }, status: 'PENDING' }, { $set: { status: 'EXPIRED' } });
}

app.get('/api/status', (req, res) => res.json({ success: true, message: 'CampusEDGE Backend is running!', version: '3.0.0', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));

app.get('/api/qr/verify', async (req, res) => {
  const data = req.query.data;
  if (!data) return res.status(400).json({ success: false, message: 'Missing QR payload data.' });
  try {
    const { payload, isExpired, isSignatureValid } = decodeMovementQr(data);
    if (!payload) return res.status(400).json({ success: false, message: 'Malformed QR Pass Payload.' });
    const currentStudent = isSignatureValid ? await getUser(payload.studentId) : null;
    const displayPayload = currentStudent ? {
      ...payload,
      rollNo: currentStudent.roll_no,
      email: currentStudent.email,
      studentName: currentStudent.name,
      hostelBlock: currentStudent.hostel_block,
      roomNumber: currentStudent.room_number
    } : payload;
    const recognizedPassType = ['ENTRY', 'EXIT', 'INTER_HOSTEL_VISITOR'].includes(payload.passType);
    return res.json({
      success: true,
      valid: isSignatureValid && !isExpired && recognizedPassType && currentStudent?.role === 'student',
      isExpired,
      isSignatureValid,
      recognizedPassType,
      payload: displayPayload,
      student: currentStudent ? { name: currentStudent.name, roll_no: currentStudent.roll_no, email: currentStudent.email, hostel_block: currentStudent.hostel_block, room_number: currentStudent.room_number } : { name: payload.studentName, roll_no: payload.rollNo, email: payload.email, hostel_block: payload.hostel_block || payload.hostelBlock, room_number: payload.roomNumber }
    });
  } catch (e) {
    return res.status(400).json({ success: false, message: 'Invalid or corrupt QR Pass data.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, roll_no, rollNo, username, identifier, password } = req.body || {};
  const loginId = String(email || roll_no || rollNo || username || identifier || '').trim();
  if (!loginId || !password) return res.status(400).json({ success: false, message: 'Enter your email / roll number and password.' });
  const row = await User.findOne({ $or: [{ email: loginId.toLowerCase() }, { roll_no: loginId.toUpperCase() }] }).lean();
  if (!row || !checkPassword(String(password), row.password_hash)) {
    return res.status(401).json({ success: false, message: 'Invalid Email, Roll Number or Password.' });
  }
  if (row.email === 'naman@campusedge.edu') await ensureDemoStudentPublishedRoom(row);
  const user = await getUser(row.id);
  res.json({ success: true, message: 'Login successful!', token: generateToken(user), student: user });
});

app.post('/api/auth/demo-login', async (req, res) => {
  const role = normalizeEnum(req.body?.role, ['STUDENT', 'ADMIN', 'GUARD'])?.toLowerCase();
  if (!role) return res.status(400).json({ success: false, message: 'Choose Student, Warden, or Guard demo access.' });
  const demos = {
    student: { email: 'naman@campusedge.edu', password: DEMO_STUDENT_PASSWORD },
    admin: { email: 'warden@campusedge.edu', password: DEMO_WARDEN_PASSWORD },
    guard: { email: 'guard@campusedge.edu', password: DEMO_GUARD_PASSWORD }
  };
  const demo = demos[role];
  const row = await User.findOne({ email: demo.email, role }).lean();
  if (!row || !checkPassword(demo.password, row.password_hash)) {
    return res.status(503).json({ success: false, message: 'This demo account is unavailable. Please use your regular sign-in or contact the app administrator.' });
  }
  if (role === 'student') await ensureDemoStudentPublishedRoom(row);
  const user = await getUser(row.id);
  res.json({ success: true, message: 'Demo sign-in successful.', token: generateToken(user), student: user });
});

app.post('/api/auth/register', async (req, res) => {
  const b = req.body || {};
  const str = v => String(v ?? '').trim();
  const data = {
    name: str(b.name).replace(/\s+/g, ' '),
    roll_no: str(b.roll_no),
    email: str(b.email).toLowerCase(),
    password: String(b.password ?? ''),
    gender: str(b.gender).toUpperCase(),
    cgpa: Number(b.cgpa),
    phone: str(b.phone) || null,
    guardian_name: str(b.guardian_name) || null,
    guardian_phone: str(b.guardian_phone) || null,
    address: str(b.address) || null,
    course: str(b.course) || 'B.Tech Computer Science & Engineering',
    year: str(b.year) || '1st Year (Semester 1)'
  };
  const phoneOk = v => !v || /^\+?[\d\s-]{10,16}$/.test(v);
  const errors = [];
  if (data.name.length < 3) errors.push('Enter your full name.');
  if (!/^\d{9,12}$/.test(data.roll_no)) errors.push('Roll number must be 9 to 12 digits.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push('Enter a valid email address.');
  if (data.password.length < 8) errors.push('Password must be at least 8 characters.');
  if (!['M', 'F'].includes(data.gender)) errors.push('Select your gender.');
  if (str(b.cgpa) === '' || !(data.cgpa >= 0 && data.cgpa <= 10)) errors.push('CGPA must be between 0 and 10.');
  if (!phoneOk(data.phone)) errors.push('Enter a valid phone number.');
  if (!phoneOk(data.guardian_phone)) errors.push("Enter a valid guardian's phone number.");
  if (errors.length) return res.status(400).json({ success: false, message: errors[0], errors });
  if (await User.exists({ email: data.email })) return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
  if (await User.exists({ roll_no: data.roll_no })) return res.status(409).json({ success: false, message: 'An account with this roll number already exists.' });

  let doc;
  try {
    doc = await User.create({
      id: await nextId('users'), roll_no: data.roll_no, name: data.name, email: data.email, password_hash: hashPassword(data.password),
      role: 'student', gender: data.gender, cgpa: round2(data.cgpa), phone: data.phone, guardian_name: data.guardian_name,
      guardian_phone: data.guardian_phone, address: data.address, course: data.course, year: data.year
    });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ success: false, message: 'An account with this email or roll number already exists.' });
    throw e;
  }
  const user = clean(doc.toObject());
  await createStudentBill(user);
  res.status(201).json({ success: true, message: `Welcome to CampusEDGE, ${user.name}!`, token: generateToken(user), student: user });
});

app.get('/api/auth/me', async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  res.json({ success: true, student: user });
});

app.get('/api/student/dashboard', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const [wallet, movements, complaints, visitorPasses, unpaidBills, notices, transactions] = await Promise.all([
    MessWallet.findOne({ student_id: user.id }).lean(),
    Movement.find({ student_id: user.id }).sort({ id: 1 }).lean(),
    Complaint.find({ student_id: user.id }).lean(),
    VisitorPass.find({ student_id: user.id }).sort({ id: 1 }).lean(),
    Bill.countDocuments({ student_id: user.id, status: 'UNPAID' }),
    Notice.find({}).sort({ id: 1 }).limit(3).lean(),
    MessTransaction.find({ student_id: user.id }).sort({ id: -1 }).limit(3).lean()
  ]);
  const w = wallet || {};
  const lastMovement = movements.length ? clean(movements[movements.length - 1]) : null;
  res.json({
    success: true,
    overview: {
      student: user,
      current_movement_status: (lastMovement && lastMovement.movement_type === 'EXIT') ? 'OUTSIDE_HOSTEL' : 'INSIDE_HOSTEL',
      last_movement: lastMovement,
      mess_wallet: { current_points: w.current_points || 0, total_recharged: w.total_recharged || 0, is_activated: w.is_activated || false, min_required_deposit: w.min_required_deposit || 10000 },
      stats: { total_movements: movements.length, late_entries_count: movements.map(decorateMovement).filter(m => m.is_late).length, pending_complaints: complaints.filter(c => c.status !== 'resolved').length, unpaid_bills_count: unpaidBills },
      visitor_passes: cleanAll(visitorPasses),
      recent_notices: cleanAll(notices),
      recent_transactions: cleanAll(transactions)
    }
  });
});

app.post('/api/qr/generate/movement', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const type = normalizeEnum(req.body?.pass_type, ['ENTRY', 'EXIT']);
  if (!type) return res.status(400).json({ success: false, message: 'Pass type must be ENTRY or EXIT.' });
  const qrData = createSignedQr(user, type, { gateLocation: (req.body && req.body.gate_location) || 'Main Gate 1' }, getRequestOrigin(req));
  res.json({ success: true, message: `Dynamic ${type} Gate Pass generated.`, pass_type: type, qr_payload: qrData.qrString, verification_url: qrData.verificationUrl, raw_payload: qrData.payload });
});

app.post('/api/qr/generate/visitor', async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  if (user.role !== 'student') return res.status(403).json({ success: false, message: 'Only students can create visitor passes.' });
  const b = req.body || {};
  const hostelId = HOSTELS.find(h => h.name === b.target_hostel && h.gender === user.gender && h.name !== user.hostel_block)?.id;
  const room = hostelId ? describeRoom(`${hostelId}-${String(b.target_room || '').trim()}`) : null;
  if (!room) return res.status(400).json({ success: false, message: 'Choose an eligible hostel and a valid room.' });
  const qrData = createSignedQr(user, 'INTER_HOSTEL_VISITOR', { targetHostel: b.target_hostel }, getRequestOrigin(req));
  const pass = await VisitorPass.create({ id: await nextId('visitor_passes'), student_id: user.id, roll_no: user.roll_no, visitor_name: user.name, visitor_roll: user.roll_no, target_hostel: b.target_hostel, target_room: String(b.target_room).trim(), visit_date: getIstNow().date, purpose: b.purpose || 'Academic Work', status: 'APPROVED' });
  res.json({ success: true, message: 'Visitor Pass generated.', pass: clean(pass.toObject()), qr_payload: qrData.qrString, verification_url: qrData.verificationUrl });
});

app.get('/api/visitor/hostels', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const hostels = HOSTELS.filter(h => h.gender === user.gender && h.name !== user.hostel_block);
  res.json({ success: true, hostels: hostels.map(hostel => ({ ...hostelSummary(hostel), rooms: ROOMS.filter(room => room.hostel_id === hostel.id).map(room => room.number) })) });
});

app.get('/api/mess/wallet', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const [wallet, recharges] = await Promise.all([
    MessWallet.findOne({ student_id: user.id }).lean(),
    MessRecharge.find({ student_id: user.id }).sort({ id: 1 }).lean()
  ]);
  res.json({ success: true, wallet: clean(wallet) || undefined, recharges: cleanAll(recharges) });
});

app.post('/api/mess/recharge', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const amount = parseFloat(req.body && req.body.amount_paid);
  if (isNaN(amount) || amount <= 0 || amount > 100000) return res.status(400).json({ success: false, message: 'Invalid recharge amount.' });
  let wallet = await MessWallet.findOne({ student_id: user.id }).lean();
  if (!wallet) {
    try {
      wallet = (await MessWallet.create({ id: await nextId('wallets'), student_id: user.id })).toObject();
    } catch (e) {
      if (e.code !== 11000) throw e;
      wallet = await MessWallet.findOne({ student_id: user.id }).lean();
    }
  }
  if (!wallet.is_activated && wallet.total_recharged + amount < wallet.min_required_deposit) {
    return res.status(400).json({ success: false, message: `The initial wallet activation requires at least ₹${wallet.min_required_deposit}.` });
  }
  let updated = await MessWallet.findOneAndUpdate({ student_id: user.id }, { $inc: { total_recharged: amount, current_points: amount }, $set: { updated_at: nowIso() } }, { returnDocument: 'after' }).lean();
  if (!updated.is_activated && updated.total_recharged >= updated.min_required_deposit) {
    updated = await MessWallet.findOneAndUpdate({ student_id: user.id }, { $set: { is_activated: true } }, { returnDocument: 'after' }).lean();
  }
  await MessRecharge.create({ id: await nextId('recharges'), wallet_id: updated.id, student_id: user.id, amount_paid: amount, points_credited: amount, payment_method: 'UPI / Online Banking', transaction_ref: `TXN_${Date.now()}_${user.id}` });
  res.json({ success: true, message: `Recharged ₹${amount}. Balance: ${updated.current_points} Pts.`, wallet: clean(updated) });
});

app.get('/api/mess/menu', (req, res) => res.json({ success: true, items: MESS_ITEMS }));

app.get('/api/mess/transactions', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  res.json({ success: true, transactions: cleanAll(await MessTransaction.find({ student_id: user.id }).sort({ id: -1 }).lean()) });
});

app.get('/api/mess/today', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const now = getIstNow();
  const menu = WEEKLY_MENU[now.day];
  const taken = await MessTransaction.find({ student_id: user.id, meal_date: now.date }).lean();
  const meals = Object.keys(MEAL_WINDOWS).map(m => {
    const txn = taken.find(t => t.meal === m);
    return { meal: m, items: menu[m].items, is_special: !!menu[m].is_special, price: getMealPrice(now.day, m), window: MEAL_WINDOWS[m].label, taken: !!txn, taken_at: txn ? txn.scanned_at : null };
  });
  res.json({ success: true, date: now.date, current_meal: getCurrentMeal(now.minutes), meals });
});

app.get('/api/mess/weekly-menu', (req, res) => res.json({ success: true, menu: WEEKLY_MENU, windows: MEAL_WINDOWS, prices: MEAL_PRICES }));

app.get('/api/admin/mess/qr/:messId', async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  const mess = MESSES.find(m => m.id === req.params.messId);
  if (!mess) return res.status(404).json({ success: false, message: 'Mess not found.' });
  res.json({ success: true, mess, sig: signMessQr(mess.id), windows: MEAL_WINDOWS, prices: MEAL_PRICES });
});

app.post('/api/mess/scan', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const { mess_id, sig } = req.body || {};
  const mess = MESSES.find(m => m.id === mess_id);
  if (!mess || sig !== signMessQr(mess_id)) return res.status(400).json({ success: false, message: 'Invalid mess QR code.' });
  const now = getIstNow();
  const meal = getCurrentMeal(now.minutes);
  if (!meal) return res.status(400).json({ success: false, message: 'No meal is being served right now. Breakfast 7-9 AM, Lunch 12-3 PM, Dinner 7-9 PM.' });

  const mealName = meal.charAt(0).toUpperCase() + meal.slice(1);
  const alreadyMsg = t => `${mealName} already taken today at ${formatIstTime(t.scanned_at)} (${t.mess_name}).`;
  const already = await MessTransaction.findOne({ student_id: user.id, meal_date: now.date, meal }).lean();
  if (already) return res.status(409).json({ success: false, message: alreadyMsg(already) });

  const wallet = await MessWallet.findOne({ student_id: user.id }).lean();
  if (!wallet || !wallet.is_activated) return res.status(400).json({ success: false, message: 'Mess wallet is not activated. Please recharge first.' });
  const price = getMealPrice(now.day, meal);
  if (wallet.current_points < price) return res.status(400).json({ success: false, message: `Insufficient balance. ${price} Pts required, you have ${wallet.current_points} Pts.` });

  const menu = WEEKLY_MENU[now.day][meal];
  let txn;
  try {
    txn = await MessTransaction.create({ id: await nextId('mess_transactions'), wallet_id: wallet.id, student_id: user.id, item_name: `${mealName}${menu.is_special ? ' (Special)' : ''}`, items: menu.items, meal, meal_date: now.date, mess_id: mess.id, mess_name: mess.name, points_deducted: price, qr_token_id: `mess-${mess.id}-${user.id}-${Date.now()}` });
  } catch (e) {
    if (e.code !== 11000) throw e;
    const dup = await MessTransaction.findOne({ student_id: user.id, meal_date: now.date, meal }).lean();
    return res.status(409).json({ success: false, message: alreadyMsg(dup) });
  }
  const updated = await MessWallet.findOneAndUpdate(
    { student_id: user.id, is_activated: true, current_points: { $gte: price } },
    { $inc: { current_points: -price }, $set: { updated_at: nowIso() } },
    { returnDocument: 'after' }
  ).lean();
  if (!updated) {
    await MessTransaction.deleteOne({ id: txn.id });
    return res.status(400).json({ success: false, message: `Insufficient balance. ${price} Pts required.` });
  }
  const saved = await MessTransaction.findOneAndUpdate({ id: txn.id }, { $set: { balance_after: updated.current_points } }, { returnDocument: 'after' }).lean();
  res.json({ success: true, message: `${mealName} entry recorded at ${mess.name}. ${price} Pts deducted.`, transaction: clean(saved), wallet: clean(updated) });
});

app.get('/api/notices', async (req, res) => res.json({ success: true, notices: cleanAll(await Notice.find({}).sort({ id: 1 }).lean()) }));

app.get('/api/bills', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  res.json({ success: true, bills: cleanAll(await Bill.find({ student_id: user.id }).lean()) });
});

app.post('/api/bills/pay', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const bill = await Bill.findOne({ id: req.body && req.body.bill_id, student_id: user.id }).lean();
  if (!bill) return res.status(404).json({ success: false, message: 'Bill not found' });
  if (bill.status === 'PAID') return res.status(400).json({ success: false, message: `Bill already paid. Receipt #${bill.receipt_no}` });
  const updated = await Bill.findOneAndUpdate({ id: bill.id, student_id: user.id, status: 'UNPAID' }, { $set: { status: 'PAID', paid_at: getIstNow().date, receipt_no: `REC-2026-${Math.floor(10000 + Math.random() * 90000)}` } }, { returnDocument: 'after' }).lean();
  if (!updated) {
    const current = await Bill.findOne({ id: bill.id, student_id: user.id }).lean();
    if (!current) return res.status(404).json({ success: false, message: 'Bill not found' });
    if (current.status === 'PAID') return res.status(400).json({ success: false, message: `Bill already paid. Receipt #${current.receipt_no}` });
    return res.status(409).json({ success: false, message: 'Bill payment could not be completed. Please refresh and retry.' });
  }
  res.json({ success: true, message: `Bill Paid Successfully! Receipt #${updated.receipt_no}`, bill: clean(updated) });
});

app.get('/api/vacation-leaves', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  res.json({ success: true, leaves: cleanAll(await VacationLeave.find({ student_id: user.id }).sort({ id: 1 }).lean()) });
});

app.post('/api/vacation-leaves', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const b = req.body || {};
  if (!String(b.reason || '').trim() || !String(b.destination || '').trim()) return res.status(400).json({ success: false, message: 'Reason and destination are required.' });
  if (!isValidDateOnly(b.start_date) || !isValidDateOnly(b.return_date) || b.return_date < b.start_date) return res.status(400).json({ success: false, message: 'Choose valid departure and return dates.' });
  const leave = await VacationLeave.create({ id: await nextId('vacation_leaves'), student_id: user.id, roll_no: user.roll_no, reason: String(b.reason).trim(), destination: String(b.destination).trim(), start_date: b.start_date, return_date: b.return_date, parent_phone: b.parent_phone || user.guardian_phone || '', status: 'PENDING' });
  res.status(201).json({ success: true, message: 'Vacation leave request submitted for warden review.', leave: clean(leave.toObject()) });
});

app.get('/api/admin/vacation-leaves', async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  const status = String(req.query.status || '').toUpperCase();
  const filter = status ? { status } : {};
  const leaves = await VacationLeave.find(filter).sort({ id: -1 }).lean();
  const users = await Promise.all([...new Set(leaves.map(leave => leave.student_id))].map(id => getUser(id)));
  const byId = new Map(users.filter(Boolean).map(student => [student.id, student]));
  res.json({ success: true, leaves: leaves.map(leave => clean({ ...leave, student_name: byId.get(leave.student_id)?.name, hostel_block: byId.get(leave.student_id)?.hostel_block, room_number: byId.get(leave.student_id)?.room_number })) });
});

app.patch('/api/admin/vacation-leaves/:id/status', async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const status = String(req.body?.status || '').toUpperCase();
  if (!['APPROVED', 'REJECTED'].includes(status)) return res.status(400).json({ success: false, message: 'Choose APPROVED or REJECTED.' });
  const leave = await VacationLeave.findOneAndUpdate({ id: Number(req.params.id), status: 'PENDING' }, { $set: { status, reviewed_at: nowIso(), reviewed_by: admin.name } }, { returnDocument: 'after' }).lean();
  if (!leave) return res.status(404).json({ success: false, message: 'Pending vacation request not found.' });
  res.json({ success: true, message: `Vacation leave ${status.toLowerCase()}.`, leave: clean(leave) });
});

app.get('/api/holidays', async (req, res) => res.json({ success: true, holidays: cleanAll(await Holiday.find({}).lean()) }));

app.get('/api/complaints', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  res.json({ success: true, complaints: cleanAll(await Complaint.find({ student_id: user.id }).sort({ id: -1 }).lean()) });
});

app.post('/api/complaints', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const b = req.body || {};
  const title = String(b.title || '').trim();
  const description = String(b.description || '').trim();
  if (!title || !description) return res.status(400).json({ success: false, message: 'Title and description are required.' });
  const complaint = await Complaint.create({ id: await nextId('complaints'), student_id: user.id, roll_no: user.roll_no, category: b.category || 'Electricity', title: title.slice(0, 120), description: description.slice(0, 1000), status: 'submitted' });
  res.json({ success: true, message: 'Complaint submitted!', complaint: clean(complaint.toObject()) });
});

app.get('/api/admin/complaints', async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  const complaints = await Complaint.find({}).sort({ id: -1 }).lean();
  const users = await Promise.all([...new Set(complaints.map(complaint => complaint.student_id))].map(id => getUser(id)));
  const byId = new Map(users.filter(Boolean).map(student => [student.id, student]));
  res.json({ success: true, complaints: complaints.map(complaint => clean({ ...complaint, student_name: byId.get(complaint.student_id)?.name, hostel_block: byId.get(complaint.student_id)?.hostel_block, room_number: byId.get(complaint.student_id)?.room_number })) });
});

app.patch('/api/admin/complaints/:id/status', async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const status = String(req.body?.status || '').toLowerCase();
  if (!['submitted', 'in_progress', 'resolved'].includes(status)) return res.status(400).json({ success: false, message: 'Choose a valid complaint status.' });
  const complaint = await Complaint.findOneAndUpdate({ id: Number(req.params.id) }, { $set: { status, updated_at: nowIso(), reviewed_by: admin.name } }, { returnDocument: 'after' }).lean();
  if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found.' });
  res.json({ success: true, message: 'Complaint status updated.', complaint: clean(complaint) });
});

app.post('/api/admin/notices', async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const body = req.body || {};
  const title = String(body.title || '').trim();
  const content = String(body.content || '').trim();
  if (!title || !content) return res.status(400).json({ success: false, message: 'Notice title and message are required.' });
  const date = getIstNow().date;
  const notice = await Notice.create({ id: await nextId('notices'), title: title.slice(0, 140), category: String(body.category || 'Hostel Notice').trim(), date, content: content.slice(0, 2000), posted_by: admin.name, is_important: Boolean(body.is_important) });
  res.status(201).json({ success: true, message: 'Notice published.', notice: clean(notice.toObject()) });
});

app.get('/api/admin/notices', async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  res.json({ success: true, notices: cleanAll(await Notice.find({}).sort({ id: -1 }).lean()) });
});

app.get('/api/movements', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  res.json({ success: true, movements: (await Movement.find({ student_id: user.id }).sort({ id: -1 }).lean()).map(decorateMovement) });
});

app.post('/api/gatepass', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const { destination, reason, leave_at, return_by } = req.body || {};
  if (!destination || !reason || !leave_at || !return_by) return res.status(400).json({ success: false, message: 'All fields are required.' });
  const leaveIso = istLocalDateTimeToIso(leave_at);
  const returnIso = istLocalDateTimeToIso(return_by);
  if (!leaveIso || !returnIso || new Date(returnIso) <= new Date(leaveIso)) return res.status(400).json({ success: false, message: 'Choose valid leave and return times; return must be later than departure.' });
  const pass = await GatePass.create({ id: await nextId('gate_passes'), student_id: user.id, roll_no: user.roll_no, student_name: user.name, hostel_block: user.hostel_block, room_number: user.room_number, destination, reason, leave_at: leaveIso, return_by: returnIso, status: 'PENDING' });
  res.json({ success: true, message: 'Gate pass request submitted. Waiting for warden approval.', pass: clean(pass.toObject()) });
});

app.get('/api/gatepass/history', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  await expirePastGatePasses();
  res.json({ success: true, passes: cleanAll(await GatePass.find({ student_id: user.id }).sort({ id: -1 }).lean()) });
});

app.get('/api/admin/gatepass', async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  await expirePastGatePasses();
  const status = String(req.query.status || '').toUpperCase();
  const [passes, pending] = await Promise.all([
    GatePass.find(status ? { status } : {}).sort({ id: -1 }).lean(),
    GatePass.countDocuments({ status: 'PENDING' })
  ]);
  const currentUsers = await Promise.all([...new Set(passes.map(pass => pass.student_id))].map(id => getUser(id)));
  const userById = new Map(currentUsers.filter(Boolean).map(student => [student.id, student]));
  const canonicalPasses = passes.map(pass => {
    const student = userById.get(pass.student_id);
    return clean({ ...pass, ...(student ? { hostel_block: student.hostel_block, room_number: student.room_number } : {}) });
  });
  res.json({ success: true, passes: canonicalPasses, pending_count: pending });
});

async function reviewGatePass(req, res, status) {
  const user = await requireAdmin(req, res);
  if (!user) return;
  await expirePastGatePasses();
  const id = parseInt(req.params.id);
  const pass = await GatePass.findOne({ id }).lean();
  if (!pass) return res.status(404).json({ success: false, message: 'Gate pass not found.' });
  if (pass.status !== 'PENDING') return res.status(400).json({ success: false, message: `Gate pass already ${pass.status.toLowerCase()}.` });
  const update = { status, reviewed_at: nowIso(), reviewed_by: user.name };
  if (status === 'REJECTED') update.reject_reason = String((req.body && req.body.reason) || '').trim() || null;
  const updated = await GatePass.findOneAndUpdate({ id, status: 'PENDING' }, { $set: update }, { returnDocument: 'after' }).lean();
  if (!updated) return res.status(400).json({ success: false, message: 'Gate pass was already reviewed.' });
  res.json({ success: true, message: `Gate pass #${id} ${status.toLowerCase()}.`, pass: clean(updated) });
}

app.patch('/api/admin/gatepass/:id/approve', (req, res) => reviewGatePass(req, res, 'APPROVED'));
app.patch('/api/admin/gatepass/:id/reject', (req, res) => reviewGatePass(req, res, 'REJECTED'));

app.get('/api/guard/dashboard', async (req, res) => {
  const guard = await requireGuard(req, res);
  if (!guard) return;
  const ist = getIstNow();
  const { all, last } = await lastMovementsByStudent();
  const todayMovements = all.filter(m => istDateKey(m.scanned_at) === ist.date);
  const lateEntries = all.map(decorateMovement).filter(m => m.is_late && istDateKey(m.scanned_at) === ist.date);
  let outsideCount = 0;
  last.forEach(m => { if (m.movement_type === 'EXIT') outsideCount++; });
  res.json({
    success: true,
    guard: { id: guard.id, name: guard.name, roll_no: guard.roll_no, role: guard.role, gate_location: guard.hostel_block || 'Main Gate 1', phone: guard.phone },
    system_status: { ist_date: ist.date, ist_time: formatIstTime(new Date()), curfew_cutoff: '8:30 PM (20:30 IST)', is_curfew_active: ist.minutes >= CURFEW_MINUTES },
    stats: { total_movements_today: todayMovements.length, today_movements: todayMovements.length, late_entries_count: lateEntries.length, students_outside: outsideCount },
    recent_movements: [...all].reverse().slice(0, 30).map(decorateMovement),
    active_late_violations: lateEntries.slice(-10).reverse()
  });
});

app.post('/api/guard/verify-scan', async (req, res) => {
  const guard = await requireGuard(req, res);
  if (!guard) return;
  let rawData = String((req.body && req.body.qr_data) || '');
  if (!rawData) return res.status(400).json({ success: false, message: 'Please provide QR Pass data.' });
  if (rawData.includes('data=')) {
    try {
      const url = new URL(rawData.startsWith('http') ? rawData : `http://localhost/${rawData}`);
      rawData = url.searchParams.get('data') || rawData;
    } catch (e) {
      rawData = rawData.substring(rawData.indexOf('data=') + 5).split('&')[0];
    }
  }
  let decoded;
  try {
    decoded = decodeMovementQr(rawData);
  } catch (e) {
    return res.status(400).json({ success: false, message: 'Invalid or corrupted QR pass data.' });
  }
  const { payload, isExpired, isSignatureValid } = decoded;
  if (!payload) return res.status(400).json({ success: false, message: 'Malformed QR Pass Payload.' });
  const isMovementPass = ['ENTRY', 'EXIT'].includes(payload.passType);
  const ist = getIstNow();
  const isLate = payload.passType === 'ENTRY' && ist.minutes > CURFEW_MINUTES;
  const lateMinutes = isLate ? ist.minutes - CURFEW_MINUTES : 0;
  const student = isSignatureValid && isMovementPass
    ? (await getUser(payload.studentId)) || (payload.rollNo ? clean(await User.findOne({ roll_no: payload.rollNo }).lean()) : null)
    : null;
  const isStudentPass = student?.role === 'student';
  const displayPayload = student ? {
    ...payload,
    rollNo: student.roll_no,
    email: student.email,
    studentName: student.name,
    hostelBlock: student.hostel_block,
    roomNumber: student.room_number
  } : payload;
  const approvedPass = student ? await GatePass.findOne({ roll_no: student.roll_no, status: 'APPROVED' }).sort({ id: -1 }).lean() : null;
  res.json({
    success: true,
    valid: isSignatureValid && !isExpired && isMovementPass && isStudentPass,
    isExpired,
    isSignatureValid,
    isMovementPass,
    isStudentPass,
    isLate,
    lateMinutes,
    payload: displayPayload,
    approvedGatePass: clean(approvedPass),
    student: student
      ? { id: student.id, name: student.name, roll_no: student.roll_no, email: student.email, hostel_block: student.hostel_block, room_number: student.room_number, phone: student.phone, guardian_phone: student.guardian_phone }
      : { name: payload.studentName, roll_no: payload.rollNo, email: payload.email, hostel_block: payload.hostelBlock, room_number: payload.roomNumber }
  });
});

app.post('/api/guard/record-movement', async (req, res) => {
  const guard = await requireGuard(req, res);
  if (!guard) return;
  const { student_id, roll_no, movement_type, gate_location, qr_token_id, notes } = req.body || {};
  if (!roll_no || !movement_type) return res.status(400).json({ success: false, message: 'Roll number and movement type (ENTRY/EXIT) are required.' });
  const type = normalizeEnum(movement_type, ['ENTRY', 'EXIT']);
  if (!type) return res.status(400).json({ success: false, message: 'Movement type must be ENTRY or EXIT.' });
  const student = (student_id ? await getUser(Number(student_id)) : null) || await getUser((await User.findOne({ roll_no: String(roll_no) }, { id: 1 }).lean())?.id);
  if (!student) return res.status(404).json({ success: false, message: `Student with roll number ${roll_no} not found.` });
  if (student.role !== 'student') return res.status(400).json({ success: false, message: 'Movement logs are only for student accounts.' });
  const scannedAt = nowIso();
  const previous = await Movement.findOne({ student_id: student.id }).sort({ id: -1 }).lean();
  if (previous && scannedAt && Date.now() - new Date(previous.scanned_at).getTime() < 30000) {
    return res.status(409).json({ success: false, message: 'Duplicate movement blocked. Wait 30 seconds before recording another scan.' });
  }
  const cooldownBefore = new Date(Date.now() - 30000).toISOString();
  const scanClaim = await User.findOneAndUpdate({
    id: student.id,
    $or: [
      { last_movement_scan_at: null },
      { last_movement_scan_at: { $lte: cooldownBefore } },
      { last_movement_scan_at: { $exists: false } }
    ]
  }, { $set: { last_movement_scan_at: scannedAt } }, { returnDocument: 'after' }).lean();
  if (!scanClaim) return res.status(409).json({ success: false, message: 'Duplicate movement blocked. Wait 30 seconds before recording another scan.' });
  const lateStatus = movementLateStatus(type, scannedAt);
  const movement = await Movement.create({
    id: await nextId('movements'), student_id: student.id, roll_no: student.roll_no, student_name: student.name,
    hostel_block: student.hostel_block || 'Not Allotted', room_number: student.room_number || '-', movement_type: type,
    gate_location: gate_location || guard.hostel_block || 'Main Gate 1', scanned_at: scannedAt, scanned_by_guard: guard.name, ...lateStatus,
    qr_token_id: qr_token_id || `guard-scan-${Date.now()}`,
    notes: notes || (lateStatus.is_late ? `Entry after 8:30 PM curfew (${lateStatus.late_minutes} mins late)` : 'Authorized movement')
  });
  res.json({ success: true, message: `${type} movement logged successfully for ${student.name} (${student.roll_no})${lateStatus.is_late ? ` [FLAGGED LATE: +${lateStatus.late_minutes}m]` : ''}.`, movement: clean(movement.toObject()) });
});

app.get('/api/guard/students/search', async (req, res) => {
  const guard = await requireGuard(req, res);
  if (!guard) return;
  const query = String(req.query.q || '').trim();
  if (!query) return res.json({ success: true, students: [] });
  const rx = new RegExp(escapeRegex(query), 'i');
  const rows = await User.find({ role: 'student', $or: [{ roll_no: rx }, { name: rx }] }, { id: 1, roll_no: 1, name: 1, email: 1, gender: 1, hostel_block: 1, room_number: 1, phone: 1, guardian_phone: 1, course: 1, year: 1 }).limit(10).lean();
  const moves = await Movement.find({ student_id: { $in: rows.map(r => r.id) } }).sort({ id: 1 }).lean();
  const students = rows.map(s => {
    const mine = moves.filter(m => m.student_id === s.id);
    const last = mine.length ? clean(mine[mine.length - 1]) : null;
    return { ...clean(s), current_movement_status: (last && last.movement_type === 'EXIT') ? 'OUTSIDE_HOSTEL' : 'INSIDE_HOSTEL', last_movement: last };
  });
  res.json({ success: true, students });
});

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

app.get('/api/allotment/hostels', async (req, res) => {
  if (!await requireUser(req, res)) return;
  res.json({ success: true, hostels: HOSTELS.map(hostelSummary) });
});

app.get('/api/allotment/me', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const round = await roundState();
  const group = await findUserGroup(user.id);
  const response = {
    success: true,
    status: round.status,
    published_at: round.published_at,
    student: { id: user.id, name: user.name, roll_no: user.roll_no, gender: user.gender, cgpa: user.cgpa },
    eligible_hostels: HOSTELS.filter(h => h.gender === user.gender).map(hostelSummary),
    group: group ? await publicGroup(group, user.id) : null,
    result: null,
    next_step: group ? null : (round.status === 'OPEN'
      ? 'Create a group or join an existing group before the warden runs allotment.'
      : 'Your account is not in the published round. Contact the warden to be included in the next allotment round.')
  };
  if (group && round.status === 'PUBLISHED') {
    const r = await AllotmentResult.findOne({ group_id: group.id }).lean();
    const mine = await AllotmentAssignment.findOne({ user_id: user.id }).lean();
    if (r && r.room_id && mine && HOSTELS.find(h => h.id === describeRoom(mine.room_id)?.hostel_id)?.gender === user.gender) {
      const seats = await AllotmentAssignment.find({ group_id: group.id, user_id: { $ne: user.id } }).lean();
      const names = await User.find({ id: { $in: seats.map(s => s.user_id) } }, { id: 1, name: 1, roll_no: 1 }).lean();
      const others = seats.map(s => ({ ...names.find(n => n.id === s.user_id), room_id: s.room_id })).sort((a, b) => a.name.localeCompare(b.name));
      response.result = {
        allotted: true, rank: r.rank, pref_rank: r.pref_rank, note: r.note || '',
        room: describeRoom(mine.room_id),
        roommates: others.filter(o => o.room_id === mine.room_id).map(o => ({ name: o.name, roll_no: o.roll_no })),
        group_elsewhere: others.filter(o => o.room_id !== mine.room_id).map(o => ({ name: o.name, room: describeRoom(o.room_id) }))
      };
    } else if (r) {
      response.result = { allotted: false, rank: r.rank, reason: r.reason || 'No valid room assignment is recorded. Please contact the warden.' };
    }
  } else if (!group && round.status === 'PUBLISHED') {
    const mine = await AllotmentAssignment.findOne({ user_id: user.id }).lean();
    const room = mine ? describeRoom(mine.room_id) : null;
    const hostel = room && HOSTELS.find(h => h.id === room.hostel_id);
    if (room && hostel?.gender === user.gender) response.result = { allotted: true, rank: null, pref_rank: null, note: 'Individual allotment', room, roommates: [], group_elsewhere: [] };
    else response.result = { allotted: false, reason: 'No valid room assignment is recorded. Please contact the warden.' };
  }
  res.json(response);
});

app.post('/api/allotment/group', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user || !await requireOpenRound(res)) return;
  if (await GroupMember.exists({ user_id: user.id })) return res.status(400).json({ success: false, message: 'You are already in a group. Leave it first.' });
  const name = String((req.body && req.body.name) || '').trim().slice(0, 40);
  if (!name) return res.status(400).json({ success: false, message: 'Group name is required.' });
  const now = nowIso();
  const id = await nextId('groups');
  await Group.create({ id, name, leader_id: user.id, gender: user.gender, invite_code: await uniqueInviteCode(), preferences: HOSTELS.filter(h => h.gender === user.gender).map(h => h.id), created_at: now });
  try {
    await GroupMember.create({ group_id: id, user_id: user.id, joined_at: now });
  } catch (e) {
    await Group.deleteOne({ id });
    if (e.code === 11000) return res.status(400).json({ success: false, message: 'You are already in a group. Leave it first.' });
    throw e;
  }
  res.status(201).json({ success: true, message: `Group "${name}" created. Share the invite link with your friends.`, group: await publicGroup(await getGroupSummary(id), user.id) });
});

app.post('/api/allotment/group/join', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user || !await requireOpenRound(res)) return;
  if (await GroupMember.exists({ user_id: user.id })) return res.status(400).json({ success: false, message: 'You are already in a group. Leave it first.' });
  const code = String((req.body && req.body.code) || '').trim().toUpperCase();
  const row = code ? await Group.findOne({ invite_code: code }).lean() : null;
  if (!row) return res.status(404).json({ success: false, message: 'Invalid invite code.' });
  const group = await getGroupSummary(row.id);
  if (group.gender !== user.gender) return res.status(400).json({ success: false, message: 'This group is for a different hostel block (boys/girls).' });
  if (group.size >= MAX_GROUP_SIZE) return res.status(400).json({ success: false, message: `This group is full (max ${MAX_GROUP_SIZE}).` });
  try {
    await GroupMember.create({ group_id: group.id, user_id: user.id, joined_at: nowIso() });
  } catch (e) {
    if (e.code === 11000) return res.status(400).json({ success: false, message: 'You are already in a group. Leave it first.' });
    throw e;
  }
  if (await GroupMember.countDocuments({ group_id: group.id }) > MAX_GROUP_SIZE) {
    await GroupMember.deleteOne({ user_id: user.id });
    return res.status(400).json({ success: false, message: `This group is full (max ${MAX_GROUP_SIZE}).` });
  }
  res.json({ success: true, message: `You joined "${group.name}".`, group: await publicGroup(await getGroupSummary(group.id), user.id) });
});

app.post('/api/allotment/group/leave', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user || !await requireOpenRound(res)) return;
  const group = await findUserGroup(user.id);
  if (!group) return res.status(400).json({ success: false, message: 'You are not in a group.' });
  await GroupMember.deleteOne({ user_id: user.id });
  const next = await GroupMember.findOne({ group_id: group.id }).sort({ joined_at: 1, user_id: 1 }).lean();
  if (!next) await Group.deleteOne({ id: group.id });
  else if (group.leader_id === user.id) await Group.updateOne({ id: group.id }, { $set: { leader_id: next.user_id } });
  res.json({ success: true, message: `You left "${group.name}".` });
});

app.put('/api/allotment/group/preferences', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user || !await requireOpenRound(res)) return;
  const group = await findUserGroup(user.id);
  if (!group) return res.status(400).json({ success: false, message: 'You are not in a group.' });
  if (group.leader_id !== user.id) return res.status(403).json({ success: false, message: 'Only the group leader can change preferences.' });
  const allowed = HOSTELS.filter(h => h.gender === group.gender).map(h => h.id);
  const prefs = Array.isArray(req.body && req.body.preferences) ? req.body.preferences : [];
  if (!prefs.length || prefs.some(p => !allowed.includes(p)) || new Set(prefs).size !== prefs.length) {
    return res.status(400).json({ success: false, message: 'Invalid hostel preferences.' });
  }
  await Group.updateOne({ id: group.id }, { $set: { preferences: prefs } });
  res.json({ success: true, message: 'Hostel preferences saved.', group: await publicGroup(await getGroupSummary(group.id), user.id) });
});

app.get('/api/admin/allotment', async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  const round = await roundState();
  const groups = await groupSummaries();
  const groupById = new Map(groups.map(g => [g.id, g]));
  const nameRows = await User.find({ id: { $in: groups.flatMap(g => g.member_ids) } }, { id: 1, name: 1, roll_no: 1 }).lean();
  const nameById = new Map(nameRows.map(u => [u.id, `${u.name} (${u.roll_no})`]));
  const mapGroup = id => {
    const g = groupById.get(id);
    return g ? { id: g.id, name: g.name, gender: g.gender, size: g.size, members: g.member_ids.map(m => nameById.get(m)) } : null;
  };
  const rows = await AllotmentResult.find({}).sort({ rank: 1 }).lean();
  const allotted = rows.filter(r => r.room_id);
  const unallotted = rows.filter(r => !r.room_id);
  const seats = await AllotmentAssignment.find({}).lean();
  const roomsByGroup = new Map();
  seats.forEach(a => {
    if (!roomsByGroup.has(a.group_id)) roomsByGroup.set(a.group_id, []);
    const list = roomsByGroup.get(a.group_id);
    if (!list.includes(a.room_id)) list.push(a.room_id);
  });
  const usedRooms = new Set(seats.map(a => a.room_id));
  const occupancy = HOSTELS.map(h => ({
    ...hostelSummary(h),
    filled: seats.filter(a => a.room_id.startsWith(`${h.id}-`)).length,
    rooms_used: ROOMS.filter(r => r.hostel_id === h.id && usedRooms.has(r.id)).length,
    rooms_total: ROOMS.filter(r => r.hostel_id === h.id).length
  }));
  const students = await User.countDocuments({ role: 'student', gender: { $in: ['M', 'F'] } });
  const groupedIds = await GroupMember.distinct('user_id');
  const grouped = await User.countDocuments({ role: 'student', gender: { $in: ['M', 'F'] }, id: { $in: groupedIds } });
  const ungroupedStudents = await User.find({ role: 'student', gender: { $in: ['M', 'F'] }, id: { $nin: groupedIds } }, { id: 1, name: 1, roll_no: 1, gender: 1, cgpa: 1 }).sort({ cgpa: -1, roll_no: 1 }).lean();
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
    ungrouped_students: ungroupedStudents,
    occupancy,
    results: allotted.map(r => ({ group_id: r.group_id, rank: r.rank, avg_cgpa: r.avg_cgpa, room_id: r.room_id, pref_rank: r.pref_rank, note: r.note || '', group: mapGroup(r.group_id), room: describeRoom(r.room_id), rooms: (roomsByGroup.get(r.group_id) || [r.room_id]).map(describeRoom) })).filter(r => r.group && r.room && HOSTELS.find(h => h.id === r.room.hostel_id)?.gender === r.group.gender && r.rooms.every(room => room && HOSTELS.find(h => h.id === room.hostel_id)?.gender === r.group.gender)),
    unallotted: unallotted.map(r => ({ group_id: r.group_id, rank: r.rank, avg_cgpa: r.avg_cgpa, reason: r.reason, group: mapGroup(r.group_id) })).filter(r => r.group),
    groups: groups.map(g => ({ id: g.id, name: g.name, gender: g.gender, size: g.size, avg_cgpa: g.avg_cgpa, members: g.member_ids.map(id => nameById.get(id)), preferences: g.preferences.map(hostelName), created_at: g.created_at }))
  });
});

app.post('/api/admin/allotment/run', async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  if ((await roundState()).status === 'PUBLISHED') return res.status(400).json({ success: false, message: 'Results are already published. Reset the round first.' });
  const { allotted, unallotted, split } = await runAllotment();
  res.json({ success: true, message: `Allotment complete: ${allotted} groups allotted${split ? ` (${split} split across rooms)` : ''}, ${unallotted} without a room. Review and publish.` });
});

app.post('/api/admin/allotment/publish', async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  if ((await roundState()).status !== 'ALLOTTED') return res.status(400).json({ success: false, message: 'Run the allotment before publishing.' });
  const seats = await AllotmentAssignment.find({}).lean();
  const users = await User.find({ id: { $in: seats.map(s => s.user_id) } }, { id: 1, hostel_block: 1, room_number: 1 }).lean();
  const byId = new Map(users.map(u => [u.id, u]));
  await AllotmentPrevious.deleteMany({});
  if (seats.length) {
    await AllotmentPrevious.insertMany(seats.map(s => ({ user_id: s.user_id, hostel_block: byId.get(s.user_id)?.hostel_block, room_number: byId.get(s.user_id)?.room_number })));
    await User.bulkWrite(seats.map(s => {
      const room = describeRoom(s.room_id);
      return { updateOne: { filter: { id: s.user_id }, update: { $set: { hostel_block: room.hostel, room_number: room.number } } } };
    }));
  }
  await AllotmentRound.updateOne({ _id: 'current' }, { $set: { status: 'PUBLISHED', published_at: nowIso() } });
  res.json({ success: true, message: 'Results published. Students can now see their rooms.' });
});

app.post('/api/admin/allotment/reset', async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  if ((await roundState()).status === 'PUBLISHED') return res.status(403).json({ success: false, message: 'Published results are locked. Contact the database administrator for a controlled correction.' });
  const previous = await AllotmentPrevious.find({}).lean();
  if (previous.length) {
    await User.bulkWrite(previous.map(p => ({ updateOne: { filter: { id: p.user_id }, update: { $set: { hostel_block: p.hostel_block, room_number: p.room_number } } } })));
  }
  await AllotmentPrevious.deleteMany({});
  await AllotmentAssignment.deleteMany({});
  await AllotmentResult.deleteMany({});
  await AllotmentRound.updateOne({ _id: 'current' }, { $set: { status: 'OPEN', run_at: null, published_at: null } }, { upsert: true });
  res.json({ success: true, message: 'Allotment reset. Group formation is open again.' });
});

app.get('/api/ratings/summary', async (req, res) => {
  if (!await requireUser(req, res)) return;
  const ratings = await RoomRating.find({}).lean();
  res.json({ success: true, categories: RATING_CATEGORIES, hostels: hostelRatingSummaries(ratings) });
});

app.get('/api/ratings/room/:roomId', async (req, res) => {
  if (!await requireUser(req, res)) return;
  const room = describeRoom(req.params.roomId);
  if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
  const ratings = await RoomRating.find({ room_id: room.id }).sort({ updated_at: -1 }).lean();
  res.json({ success: true, room, ...ratingSummary(ratings), reviews: ratings.slice(0, 20).map(publicReview) });
});

app.get('/api/ratings/me', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const room = roomForUser(user);
  const myRatings = await RoomRating.find({ user_id: user.id }).sort({ updated_at: -1 }).lean();
  const current = room ? myRatings.find(r => r.room_id === room.id) || null : null;
  let roomSummary = null;
  if (room) {
    const list = await RoomRating.find({ room_id: room.id }).sort({ updated_at: -1 }).lean();
    roomSummary = { ...ratingSummary(list), reviews: list.slice(0, 10).map(publicReview) };
  }
  res.json({
    success: true,
    categories: RATING_CATEGORIES,
    room: room ? describeRoom(room.id) : null,
    can_rate: !!room,
    reason: room ? null : 'You can rate a room once you have been allotted one through hostel allotment.',
    my_rating: current ? publicReview(current) : null,
    room_summary: roomSummary,
    past_ratings: myRatings.filter(r => !room || r.room_id !== room.id).map(r => ({ ...publicReview(r), room: describeRoom(r.room_id) }))
  });
});

app.post('/api/ratings', async (req, res) => {
  const user = await requireStudent(req, res);
  if (!user) return;
  const room = roomForUser(user);
  if (!room) return res.status(403).json({ success: false, message: 'You can only rate the room you have been allotted.' });
  const b = req.body || {};
  const scores = {};
  for (const c of RATING_CATEGORIES) {
    const v = Number(b[c.key]);
    if (!Number.isInteger(v) || v < 1 || v > 5) return res.status(400).json({ success: false, message: `${c.label} must be a whole number from 1 to 5.` });
    scores[c.key] = v;
  }
  const comment = String(b.comment || '').trim();
  if (comment.length > 500) return res.status(400).json({ success: false, message: 'Comment must be 500 characters or less.' });
  const overall = round1(RATING_CATEGORIES.reduce((sum, c) => sum + scores[c.key], 0) / RATING_CATEGORIES.length);
  const existing = await RoomRating.findOne({ room_id: room.id, user_id: user.id }).lean();
  let saved;
  if (existing) {
    saved = await RoomRating.findOneAndUpdate({ id: existing.id }, { $set: { ...scores, overall, comment, user_name: user.name, semester: CURRENT_SEMESTER, updated_at: nowIso() } }, { returnDocument: 'after' }).lean();
  } else {
    try {
      saved = (await RoomRating.create({ id: await nextId('ratings'), room_id: room.id, hostel_id: room.hostel_id, user_id: user.id, user_name: user.name, ...scores, overall, comment, semester: CURRENT_SEMESTER })).toObject();
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ success: false, message: 'You have already rated this room. Refresh and edit your rating.' });
      throw e;
    }
  }
  res.status(existing ? 200 : 201).json({ success: true, message: existing ? 'Your rating was updated.' : 'Thanks! Your room rating was saved.', rating: publicReview(saved) });
});

app.get('/api/admin/ratings', async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  const ratings = await RoomRating.find({}).lean();
  const byRoom = new Map();
  ratings.forEach(r => {
    if (!byRoom.has(r.room_id)) byRoom.set(r.room_id, []);
    byRoom.get(r.room_id).push(r);
  });
  const rooms = [...byRoom.entries()].map(([roomId, list]) => ({ room: describeRoom(roomId), ...ratingSummary(list) })).filter(room => room.room && room.count >= 3);
  const recent = [...ratings].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 15);
  res.json({
    success: true,
    categories: RATING_CATEGORIES,
    total: ratings.length,
    hostels: hostelRatingSummaries(ratings),
    lowest_rooms: rooms.sort((a, b) => a.overall - b.overall || b.count - a.count).slice(0, 10),
    recent_reviews: recent.map(publicReview)
  });
});

app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API route not found.' }));

app.use(express.static(path.join(__dirname, '../frontend')));
app.use((req, res, next) => {
  if (!req.path.startsWith('/api') && req.method === 'GET' && process.env.VERCEL) return res.status(404).send('Not found');
  if (!req.path.startsWith('/api') && req.method === 'GET') return res.sendFile(path.join(__dirname, '../frontend/index.html'));
  next();
});

app.use((err, req, res, next) => {
  console.error(err);
  const badJson = err.type === 'entity.parse.failed';
  res.status(badJson ? 400 : 500).json({ success: false, message: badJson ? 'Invalid JSON in request body.' : 'Something went wrong on the server.' });
});

async function start() {
  if (process.argv.includes('--reset-db')) {
    await mongoose.connect(MONGODB_URI, { dbName: MONGODB_DB, serverSelectionTimeoutMS: 10000 });
    await mongoose.connection.dropDatabase();
    console.log(`Database "${MONGODB_DB}" deleted. Demo data will be recreated on next start.`);
    await mongoose.disconnect();
    return;
  }
  await initializeDatabase();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT} (MongoDB connected)`));
}

module.exports = app;
if (require.main === module) {
  start().catch(error => {
    console.error('Server startup failed:', error.message);
    process.exitCode = 1;
  });
}
