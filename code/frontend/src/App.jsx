import React, { useState, useEffect, useRef, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';

const BASE_URL = 'http://localhost:5000/api';

async function apiRequest(endpoint, method = 'GET', body = null) {
  const token = localStorage.getItem('campusedge_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const config = { method, headers };
  if (body) config.body = JSON.stringify(body);

  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, config);
    return await res.json();
  } catch (e) {
    return { success: false, message: 'Server Connection Error' };
  }
}

const AuthContext = createContext();

function AuthProvider({ children }) {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { checkLoggedIn(); }, []);

  async function checkLoggedIn() {
    const token = localStorage.getItem('campusedge_token');
    if (!token) { setLoading(false); return; }
    const res = await apiRequest('/auth/me');
    if (res.success && res.student) setStudent(res.student);
    else {
      try {
        const parts = token.split('.');
        const payloadStr = Buffer.from(parts[1] || parts[0], 'base64').toString('utf-8');
        const payload = JSON.parse(payloadStr);
        if (payload && (payload.id || payload.roll_no || payload.email)) {
          setStudent(payload);
          setLoading(false);
          return;
        }
      } catch (e) {}
      localStorage.removeItem('campusedge_token');
      setStudent(null);
    }
    setLoading(false);
  }

  async function login(email, password) {
    const res = await apiRequest('/auth/login', 'POST', { email, password });
    if (res.success && res.token) {
      localStorage.setItem('campusedge_token', res.token);
      setStudent(res.student || { roll_no: email, email });
      return { success: true };
    }
    return { success: false, message: res.message || 'Login failed' };
  }

  function logout() {
    localStorage.removeItem('campusedge_token');
    setStudent(null);
  }

  return (
    <AuthContext.Provider value={{ student, setStudent, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

function StudentLogin({ title = 'Student Portal Login', defaultEmail = 'naman@campusedge.edu', defaultPassword = 'student123' }) {
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState(defaultPassword);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (!res.success) setError(res.message);
  }

  return (
    <div style={{ maxWidth: '380px', margin: '40px auto', padding: '20px', border: '2px solid #000000', borderRadius: '6px', background: '#FFFFFF', color: '#000000' }}>
      <h3 style={{ marginTop: 0, color: '#000000' }}>{title}</h3>
      {error && <p style={{ color: '#000000', fontWeight: 'bold' }}>{error}</p>}
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '10px' }}>
          <label style={{ display: 'block', fontWeight: 'bold', color: '#000000' }}>Email / Roll No:</label>
          <input type="text" value={email} onChange={e => setEmail(e.target.value)} style={{ width: '100%', padding: '8px', border: '2px solid #000000', background: '#FFFFFF', color: '#000000' }} required />
        </div>
        <div style={{ marginBottom: '10px' }}>
          <label style={{ display: 'block', fontWeight: 'bold', color: '#000000' }}>Password:</label>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input 
              type={showPassword ? "text" : "password"} 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              style={{ width: '100%', padding: '8px 36px 8px 8px', border: '2px solid #000000', background: '#FFFFFF', color: '#000000' }} 
              required 
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: 'absolute',
                right: '8px',
                background: 'none',
                border: 'none',
                color: '#000000',
                cursor: 'pointer',
                fontSize: '16px',
                padding: '4px'
              }}
              title={showPassword ? "Hide password" : "Show password"}
            >
              <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
            </button>
          </div>
        </div>
        <button type="submit" style={{ padding: '8px 16px', background: '#000000', color: '#FFFFFF', border: '2px solid #000000', cursor: 'pointer', fontWeight: 'bold' }} disabled={loading}>
          {loading ? 'Logging in...' : 'Sign In'}
        </button>
      </form>
    </div>
  );
}

function StudentPortalContent() {
  const { student, logout } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [complaintCategory, setComplaintCategory] = useState('Room Cleaning');

  useEffect(() => {
    apiRequest('/student/dashboard').then(res => { if (res.success) setData(res.overview); });
  }, []);

  return (
    <div style={{ border: '2px solid #000000', padding: '20px', background: '#FFFFFF', color: '#000000' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #000000', paddingBottom: '10px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#000000' }}>Student Portal: {student?.name}</h2>
          <span style={{ fontSize: '13px', color: '#000000' }}>Roll No: <b>{student?.roll_no}</b> | {student?.hostel_block}, Room <b>{student?.room_number}</b></span>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button onClick={() => setShowProfile(!showProfile)} style={{ padding: '6px 12px', background: '#FFFFFF', color: '#000000', border: '2px solid #000000', cursor: 'pointer', fontWeight: 'bold' }}>
            {showProfile ? 'Hide Profile' : 'View Profile'}
          </button>
          <button onClick={logout} style={{ padding: '6px 12px', background: '#000000', color: '#FFFFFF', border: '2px solid #000000', cursor: 'pointer' }}>Logout</button>
        </div>
      </div>

      {showProfile && (
        <div style={{ border: '2px solid #000000', padding: '15px', marginTop: '15px', background: '#FFFFFF' }}>
          <h3 style={{ marginTop: 0, color: '#000000' }}>Student Profile & Inter-Hostel Visitor Details</h3>
          <p>Name: <b>{student?.name}</b> | Roll No: <b>{student?.roll_no}</b> | Email: <b>{student?.email}</b></p>
          <p>Hostel & Room: <b>{student?.hostel_block}, Room {student?.room_number}</b></p>
          <p>Guardian: <b>{student?.guardian_name} ({student?.guardian_phone})</b></p>
          <p>Calculated Late Entries (Closing 8:30 PM): <b>{data?.stats?.late_entries_count || 0} Late Scans</b></p>
        </div>
      )}

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '15px 0' }}>
        {['dashboard', 'qr-pass', 'gate-pass', 'visitor-pass', 'mess-wallet', 'notices', 'bills', 'vacation', 'holidays', 'complaints', 'movements'].map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{ padding: '6px 12px', background: activeTab === t ? '#000000' : '#FFFFFF', color: activeTab === t ? '#FFFFFF' : '#000000', border: '2px solid #000000', cursor: 'pointer', fontWeight: 'bold' }}>
            {t.replace('-', ' ')}
          </button>
        ))}
      </div>

      {activeTab === 'dashboard' && (
        <div style={{ border: '2px solid #000000', padding: '15px', background: '#FFFFFF' }}>
          <h3 style={{ color: '#000000' }}>Dashboard Overview</h3>
          <p style={{ color: '#000000' }}>Movement Status: <b>{data?.current_movement_status}</b></p>
          <p style={{ color: '#000000' }}>Mess Points Balance: <b>{data?.mess_wallet?.current_points} Pts</b></p>
          <p style={{ color: '#000000' }}>Calculated Late Entries (Hostel Closing 8:30 PM): <b>{data?.stats?.late_entries_count || 0} Late Scans</b></p>
        </div>
      )}

      {activeTab === 'gate-pass' && <GatePassTab />}

      {activeTab === 'mess-wallet' && <MessWalletTab />}

      {activeTab === 'complaints' && (
        <div style={{ border: '2px solid #000000', padding: '15px', background: '#FFFFFF' }}>
          <h3 style={{ color: '#000000' }}>Lodge Room Maintenance Complaint</h3>
          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', fontWeight: 'bold' }}>Select Complaint Category:</label>
            <select value={complaintCategory} onChange={e => setComplaintCategory(e.target.value)} style={{ padding: '8px', border: '2px solid #000000', width: '100%' }}>
              <option value="Room Cleaning">Room Cleaning / Housekeeping</option>
              <option value="Furniture">Furniture Repair / Almirah</option>
              <option value="Plumbing/Water">Plumbing / Water Leakage</option>
              <option value="Electricity">Electricity / Power Supply</option>
              <option value="AC/Fan">AC / Ceiling Fan</option>
              <option value="WiFi/Internet">WiFi / Internet Connectivity</option>
              <option value="Others">Others</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}

const boxStyle = { border: '2px solid #000000', padding: '15px', background: '#FFFFFF', color: '#000000' };
const inputStyle = { width: '100%', padding: '8px', border: '2px solid #000000', background: '#FFFFFF', color: '#000000', boxSizing: 'border-box' };
const cellStyle = { border: '1px solid #000000', padding: '6px', textAlign: 'left', verticalAlign: 'top' };
const statusColors = { PENDING: '#000000', APPROVED: '#15803d', REJECTED: '#dc2626' };

function btnStyle(dark) {
  return { padding: '6px 12px', background: dark ? '#000000' : '#FFFFFF', color: dark ? '#FFFFFF' : '#000000', border: '2px solid #000000', cursor: 'pointer', fontWeight: 'bold' };
}

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
}

function GatePassTab() {
  const emptyForm = { destination: '', reason: '', leave_at: '', return_by: '' };
  const [passes, setPasses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [msg, setMsg] = useState('');
  const [lastSync, setLastSync] = useState(null);

  async function loadPasses() {
    const res = await apiRequest('/gatepass/history');
    if (res.success) {
      setPasses(res.passes);
      setLastSync(new Date());
    }
  }

  useEffect(() => {
    loadPasses();
    const timer = setInterval(loadPasses, 5000);
    return () => clearInterval(timer);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    const res = await apiRequest('/gatepass', 'POST', form);
    setMsg(res.message);
    if (res.success) {
      setForm(emptyForm);
      loadPasses();
    }
  }

  return (
    <div style={boxStyle}>
      <h3 style={{ marginTop: 0 }}>Request Gate Pass</h3>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div>
          <label style={{ display: 'block', fontWeight: 'bold' }}>Destination:</label>
          <input value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value })} style={inputStyle} required />
        </div>
        <div>
          <label style={{ display: 'block', fontWeight: 'bold' }}>Reason:</label>
          <input value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} style={inputStyle} required />
        </div>
        <div>
          <label style={{ display: 'block', fontWeight: 'bold' }}>Leaving At:</label>
          <input type="datetime-local" value={form.leave_at} onChange={e => setForm({ ...form, leave_at: e.target.value })} style={inputStyle} required />
        </div>
        <div>
          <label style={{ display: 'block', fontWeight: 'bold' }}>Return By:</label>
          <input type="datetime-local" value={form.return_by} onChange={e => setForm({ ...form, return_by: e.target.value })} style={inputStyle} required />
        </div>
        <div>
          <button type="submit" style={btnStyle(true)}>Submit Request</button>
        </div>
      </form>
      {msg && <p style={{ fontWeight: 'bold' }}>{msg}</p>}

      <h3>Gate Pass History</h3>
      <p style={{ fontSize: '12px' }}>Status auto-refreshes every 5 seconds{lastSync ? ` · last synced ${lastSync.toLocaleTimeString()}` : ''}</p>
      {passes.length === 0 ? <p>No gate pass requests yet.</p> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr>
                {['#', 'Requested', 'Destination', 'Reason', 'Leaving', 'Return By', 'Status', 'Remarks'].map(h => <th key={h} style={cellStyle}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {passes.map(p => (
                <tr key={p.id}>
                  <td style={cellStyle}>{p.id}</td>
                  <td style={cellStyle}>{formatDateTime(p.created_at)}</td>
                  <td style={cellStyle}>{p.destination}</td>
                  <td style={cellStyle}>{p.reason}</td>
                  <td style={cellStyle}>{formatDateTime(p.leave_at)}</td>
                  <td style={cellStyle}>{formatDateTime(p.return_by)}</td>
                  <td style={{ ...cellStyle, fontWeight: 'bold', color: statusColors[p.status] }}>{p.status}</td>
                  <td style={cellStyle}>{p.status === 'REJECTED' ? (p.reject_reason || 'No reason given') : p.reviewed_by ? `By ${p.reviewed_by}` : 'Awaiting warden'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function MessWalletTab() {
  const [wallet, setWallet] = useState(null);
  const [today, setToday] = useState(null);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    apiRequest('/mess/wallet').then(res => { if (res.success) setWallet(res.wallet); });
    apiRequest('/mess/today').then(res => { if (res.success) setToday(res); });
    apiRequest('/mess/transactions').then(res => { if (res.success) setTransactions(res.transactions); });
  }, []);

  return (
    <div style={boxStyle}>
      <h3 style={{ marginTop: 0 }}>Mess Wallet</h3>
      <p>Balance: <b>{wallet?.current_points ?? 0} Pts</b> | Total Recharged: <b>₹{wallet?.total_recharged ?? 0}</b> | Status: <b>{wallet?.is_activated ? 'Active' : 'Not Activated'}</b></p>
      <p style={{ fontSize: '13px' }}>Scan the QR code at the mess entry with your phone camera to mark your meal. One entry per meal per day.</p>

      <h3>Today's Menu {today?.date ? `(${today.date})` : ''}</h3>
      {today && (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr>
              {['Meal', 'Timing', 'Menu', 'Price', 'Status'].map(h => <th key={h} style={cellStyle}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {today.meals.map(m => (
              <tr key={m.meal} style={{ background: today.current_meal === m.meal ? '#F8F9FA' : '#FFFFFF' }}>
                <td style={{ ...cellStyle, fontWeight: 'bold', textTransform: 'capitalize' }}>{m.meal}{m.is_special ? ' ★' : ''}</td>
                <td style={cellStyle}>{m.window}</td>
                <td style={cellStyle}>{m.items}</td>
                <td style={cellStyle}>{m.price} Pts</td>
                <td style={{ ...cellStyle, fontWeight: 'bold' }}>{m.taken ? `Taken at ${new Date(m.taken_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : today.current_meal === m.meal ? 'Serving now' : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p style={{ fontSize: '12px' }}>★ Special meal (Paneer / Egg) charged at 75 Pts</p>

      <h3>Recent Mess Transactions</h3>
      {transactions.length === 0 ? <p>No transactions yet.</p> : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr>
              {['Date & Time', 'Meal', 'Mess', 'Deducted', 'Balance After'].map(h => <th key={h} style={cellStyle}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {transactions.map(t => (
              <tr key={t.id}>
                <td style={cellStyle}>{formatDateTime(t.scanned_at)}</td>
                <td style={cellStyle}>{t.item_name}</td>
                <td style={cellStyle}>{t.mess_name || '-'}</td>
                <td style={cellStyle}>{t.points_deducted} Pts</td>
                <td style={cellStyle}>{t.balance_after} Pts</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function MessScanPage() {
  const { student, loading } = useContext(AuthContext);
  const [result, setResult] = useState(null);
  const scanned = useRef(false);

  useEffect(() => {
    if (!student || scanned.current) return;
    scanned.current = true;
    const params = new URLSearchParams(window.location.search);
    apiRequest('/mess/scan', 'POST', { mess_id: params.get('mess'), sig: params.get('sig') }).then(setResult);
  }, [student]);

  if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;
  if (!student) return <StudentLogin title="Login to Mark Mess Entry" />;
  if (!result) return <div style={{ padding: '40px', textAlign: 'center' }}>Recording mess entry...</div>;

  const txn = result.transaction;
  return (
    <div style={{ maxWidth: '460px', margin: '20px auto', padding: '20px', border: `3px solid ${result.success ? '#15803d' : '#dc2626'}`, background: '#FFFFFF', color: '#000000' }}>
      <h2 style={{ marginTop: 0, textAlign: 'center', color: result.success ? '#15803d' : '#dc2626' }}>
        {result.success ? '🟢 ENTRY RECORDED' : '🔴 ENTRY DENIED'}
      </h2>
      <p style={{ fontWeight: 'bold', textAlign: 'center' }}>{result.message}</p>
      {txn && (
        <div style={{ border: '2px solid #000000', padding: '10px', background: '#F8F9FA', fontSize: '14px', lineHeight: '1.6' }}>
          <p style={{ margin: 0 }}>Student: <b>{student.name}</b> ({student.roll_no})</p>
          <p style={{ margin: 0 }}>Mess: <b>{txn.mess_name}</b></p>
          <p style={{ margin: 0 }}>Meal: <b>{txn.item_name}</b></p>
          <p style={{ margin: 0 }}>Menu: {txn.items}</p>
          <p style={{ margin: 0 }}>Time: <b>{formatDateTime(txn.scanned_at)}</b></p>
          <p style={{ margin: 0 }}>Deducted: <b>{txn.points_deducted} Pts</b> | Balance: <b>{txn.balance_after} Pts</b></p>
        </div>
      )}
    </div>
  );
}

function AdminGatePassTab() {
  const [passes, setPasses] = useState([]);
  const [filter, setFilter] = useState('PENDING');
  const [reasons, setReasons] = useState({});
  const [msg, setMsg] = useState('');
  const [pendingCount, setPendingCount] = useState(0);

  async function loadPasses() {
    const res = await apiRequest(`/admin/gatepass${filter ? `?status=${filter}` : ''}`);
    if (res.success) {
      setPasses(res.passes);
      setPendingCount(res.pending_count);
    }
  }

  useEffect(() => {
    loadPasses();
    const timer = setInterval(loadPasses, 5000);
    return () => clearInterval(timer);
  }, [filter]);

  async function review(id, action) {
    const res = await apiRequest(`/admin/gatepass/${id}/${action}`, 'PATCH', action === 'reject' ? { reason: reasons[id] || '' } : null);
    setMsg(res.message);
    loadPasses();
  }

  return (
    <div style={boxStyle}>
      <h3 style={{ marginTop: 0 }}>Gate Pass Requests ({pendingCount} pending)</h3>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
        {[['PENDING', 'Pending'], ['APPROVED', 'Approved'], ['REJECTED', 'Rejected'], ['', 'All']].map(([value, label]) => (
          <button key={label} onClick={() => setFilter(value)} style={btnStyle(filter === value)}>{label}</button>
        ))}
      </div>
      {msg && <p style={{ fontWeight: 'bold' }}>{msg}</p>}
      <p style={{ fontSize: '12px' }}>List auto-refreshes every 5 seconds</p>
      {passes.length === 0 ? <p>No gate passes here.</p> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr>
                {['#', 'Student', 'Room', 'Destination', 'Reason', 'Leaving', 'Return By', 'Status', 'Action'].map(h => <th key={h} style={cellStyle}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {passes.map(p => (
                <tr key={p.id}>
                  <td style={cellStyle}>{p.id}</td>
                  <td style={cellStyle}>{p.student_name}<br />{p.roll_no}</td>
                  <td style={cellStyle}>{p.hostel_block}, {p.room_number}</td>
                  <td style={cellStyle}>{p.destination}</td>
                  <td style={cellStyle}>{p.reason}</td>
                  <td style={cellStyle}>{formatDateTime(p.leave_at)}</td>
                  <td style={cellStyle}>{formatDateTime(p.return_by)}</td>
                  <td style={{ ...cellStyle, fontWeight: 'bold', color: statusColors[p.status] }}>{p.status}</td>
                  <td style={cellStyle}>
                    {p.status === 'PENDING' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '160px' }}>
                        <button onClick={() => review(p.id, 'approve')} style={btnStyle(true)}>Approve</button>
                        <input placeholder="Reject reason (optional)" value={reasons[p.id] || ''} onChange={e => setReasons({ ...reasons, [p.id]: e.target.value })} style={{ ...inputStyle, padding: '4px' }} />
                        <button onClick={() => review(p.id, 'reject')} style={{ ...btnStyle(false), color: '#dc2626', borderColor: '#dc2626' }}>Reject</button>
                      </div>
                    ) : p.status === 'REJECTED' ? (p.reject_reason || 'No reason given') : `By ${p.reviewed_by}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AdminMessQrTab() {
  const [qr, setQr] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/admin/mess/qr/AGIRA').then(res => {
      if (res.success) setQr(res);
      else setError(res.message);
    });
  }, []);

  if (error) return <div style={boxStyle}><p style={{ color: '#dc2626', fontWeight: 'bold' }}>{error}</p></div>;
  if (!qr) return <div style={boxStyle}>Loading QR...</div>;

  const scanUrl = `${window.location.origin}/mess-scan?mess=${qr.mess.id}&sig=${qr.sig}`;

  return (
    <div style={{ ...boxStyle, textAlign: 'center' }}>
      <h3 style={{ marginTop: 0 }}>Mess Entry QR: {qr.mess.name}</h3>
      <QRCodeSVG value={scanUrl} size={260} />
      <p style={{ fontSize: '13px' }}>Print and display at the mess entry. Students scan it with their phone camera to mark entry.</p>
      <table style={{ margin: '10px auto', borderCollapse: 'collapse', fontSize: '13px' }}>
        <tbody>
          {Object.entries(qr.windows).map(([meal, w]) => (
            <tr key={meal}>
              <td style={{ ...cellStyle, fontWeight: 'bold', textTransform: 'capitalize' }}>{meal}</td>
              <td style={cellStyle}>{w.label}</td>
              <td style={cellStyle}>{meal === 'breakfast' ? `${qr.prices.breakfast} Pts` : `${qr.prices.regular} Pts (${qr.prices.special} Pts special)`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button onClick={() => window.print()} style={btnStyle(true)}>Print QR</button>
    </div>
  );
}

function StudentPage() {
  const { student, loading } = useContext(AuthContext);
  if (loading) return <div>Loading...</div>;
  return student ? <StudentPortalContent /> : <StudentLogin />;
}

function PassVerificationPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const dataParam = params.get('data');
    if (!dataParam) {
      setError('No QR Pass data provided in link.');
      setLoading(false);
      return;
    }
    apiRequest(`/qr/verify?data=${encodeURIComponent(dataParam)}`)
      .then(res => {
        if (res.success) {
          setData(res);
        } else {
          setError(res.message || 'Verification Failed');
        }
        setLoading(false);
      })
      .catch(() => {
        setError('Server Connection Error during pass verification.');
        setLoading(false);
      });
  }, []);

  if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Verifying Digital HMAC Signature...</div>;

  const { valid, isExpired, isSignatureValid, payload, student } = data || {};

  return (
    <div style={{ maxWidth: '460px', margin: '20px auto', padding: '20px', border: `3px solid ${valid ? '#000000' : '#dc2626'}`, background: '#FFFFFF', color: '#000000' }}>
      <div style={{ textAlign: 'center', borderBottom: '2px solid #000000', paddingBottom: '10px', marginBottom: '15px' }}>
        <h2 style={{ margin: 0, color: valid ? '#000000' : '#dc2626' }}>
          {valid ? '🟢 VALID GATE MOVEMENT PASS' : isExpired ? '🔴 EXPIRED GATE PASS' : '🔴 INVALID / TAMPERED PASS'}
        </h2>
        <p style={{ fontSize: '12px', marginTop: '4px' }}>Thapar CampusEDGE Security Verification</p>
      </div>

      {error ? (
        <p style={{ color: '#dc2626', fontWeight: 'bold', textAlign: 'center' }}>{error}</p>
      ) : (
        <div style={{ fontSize: '14px', lineHeight: '1.6' }}>
          <div style={{ border: '2px solid #000000', padding: '10px', marginBottom: '15px', background: '#F8F9FA' }}>
            <p style={{ margin: '0 0 4px' }}>Student Name: <b>{student?.name || payload?.studentName}</b></p>
            <p style={{ margin: '0 0 4px' }}>Roll Number: <b>{student?.roll_no || payload?.rollNo}</b></p>
            <p style={{ margin: '0 0 4px' }}>Email: <b>{student?.email || payload?.email}</b></p>
            <p style={{ margin: 0 }}>Hostel & Room: <b>{student?.hostel_block || payload?.hostelBlock}, Room {student?.room_number || payload?.roomNumber}</b></p>
          </div>

          <p>Pass Category: <b>{payload?.passType}</b></p>
          <p>Gate Location: <b>{payload?.gateLocation || 'Main Gate 1'}</b></p>
          <p>Issued At: <b>{payload?.issuedAt ? new Date(payload.issuedAt).toLocaleString() : 'N/A'}</b></p>
          <p>Expires At: <b>{payload?.expiresAt ? new Date(payload.expiresAt).toLocaleString() : 'N/A'}</b></p>
          <p>HMAC Signature: <b>{isSignatureValid ? 'VALIDATED 🔒' : 'INVALID ⚠️'}</b></p>
        </div>
      )}
    </div>
  );
}

function HomePage() {
  return (
    <div style={{ border: '2px solid #000000', padding: '20px', background: '#FFFFFF', color: '#000000' }}>
      <h2 style={{ color: '#000000', marginTop: 0 }}>CampusEDGE Hostel Allotment System</h2>
      <p style={{ color: '#555555' }}>Unified Smart Hostel Management System & Student Portal</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '15px', marginTop: '20px' }}>
        <div style={{ border: '2px solid #000000', padding: '15px' }}>
          <h3>🎓 Student Portal</h3>
          <p style={{ fontSize: '13px' }}>Room preferences, CGPA merit allotment, signed dynamic QR passes, and mess credits.</p>
          <Link to="/student" style={{ display: 'inline-block', marginTop: '10px', padding: '6px 12px', background: '#000000', color: '#FFFFFF', textDecoration: 'none', fontWeight: 'bold' }}>
            Open Student Portal →
          </Link>
        </div>

        <div style={{ border: '2px solid #000000', padding: '15px' }}>
          <h3>👑 Admin Dashboard</h3>
          <p style={{ fontSize: '13px' }}>Warden console: CGPA merit allotment execution, gate pass approvals, and mess QR generation.</p>
          <Link to="/admin" style={{ display: 'inline-block', marginTop: '10px', padding: '6px 12px', border: '2px solid #000000', color: '#000000', textDecoration: 'none', fontWeight: 'bold' }}>
            Open Admin Dashboard →
          </Link>
        </div>

        <div style={{ border: '2px solid #10b981', padding: '15px' }}>
          <h3 style={{ color: '#047857' }}>🛡️ Guard Portal</h3>
          <p style={{ fontSize: '13px' }}>Security checkpoint station: QR pass verification, 8:30 PM curfew enforcement, and movement logs.</p>
          <Link to="/guard" style={{ display: 'inline-block', marginTop: '10px', padding: '6px 12px', background: '#10b981', color: '#FFFFFF', textDecoration: 'none', fontWeight: 'bold' }}>
            Open Guard Portal →
          </Link>
        </div>
      </div>
    </div>
  );
}

function GuardPage() {
  const { student, loading, logout } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('scan');
  const [cameraActive, setCameraActive] = useState(false);
  const [qrInput, setQrInput] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [movements, setMovements] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);
  const qrScannerRef = useRef(null);

  useEffect(() => {
    if (student && (student.role === 'guard' || student.role === 'admin')) {
      loadData();
    }
    return () => { stopCamera(); };
  }, [student]);

  async function startCamera() {
    setCameraActive(true);
    setTimeout(async () => {
      try {
        if (!window.Html5Qrcode) {
          alert('Camera library loading. Please try again or test with demo pass.');
          setCameraActive(false);
          return;
        }
        const html5QrCode = new window.Html5Qrcode('guard-camera-viewfinder-vite');
        qrScannerRef.current = html5QrCode;
        await html5QrCode.start(
          { facingMode: 'environment' },
          { fps: 15, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            stopCamera();
            setQrInput(decodedText);
            apiRequest('/guard/verify-scan', 'POST', { qr_data: decodedText }).then(res => {
              setVerifyResult(res.success ? res : { error: res.message });
            });
          },
          () => {}
        );
      } catch (e) {
        alert('Camera Error: ' + e.message);
        setCameraActive(false);
      }
    }, 150);
  }

  async function stopCamera() {
    if (qrScannerRef.current) {
      try { await qrScannerRef.current.stop(); qrScannerRef.current.clear(); } catch (e) {}
      qrScannerRef.current = null;
    }
    setCameraActive(false);
  }

  async function loadData() {
    const res = await apiRequest('/guard/dashboard');
    if (res.success) {
      setDashboard(res);
      setMovements(res.recent_movements || []);
    }
  }

  async function handleVerify(e) {
    if (e) e.preventDefault();
    if (!qrInput.trim()) return;
    const res = await apiRequest('/guard/verify-scan', 'POST', { qr_data: qrInput.trim() });
    setVerifyResult(res.success ? res : { error: res.message || 'Verification Failed' });
  }

  async function handleRecord(movementType) {
    if (!verifyResult || !verifyResult.student) return;
    const res = await apiRequest('/guard/record-movement', 'POST', {
      student_id: verifyResult.student.id,
      roll_no: verifyResult.student.roll_no,
      movement_type: movementType,
      gate_location: dashboard?.guard?.gate_location || 'Main Gate 1',
      qr_token_id: verifyResult.payload?.tokenId
    });
    if (res.success) {
      setActionMessage(res.message);
      setVerifyResult(null);
      setQrInput('');
      loadData();
    } else {
      alert(res.message);
    }
  }

  if (loading) return <div>Loading...</div>;
  if (!student) return <StudentLogin title="Security Guard Login" defaultEmail="guard@campusedge.edu" defaultPassword="guard123" />;
  if (student.role !== 'guard' && student.role !== 'admin') {
    return (
      <div style={{ border: '2px solid #000000', padding: '20px', background: '#FFFFFF', color: '#000000' }}>
        <h2 style={{ marginTop: 0 }}>Security Guard Access Only</h2>
        <p>You are logged in as <b>{student.name}</b> ({student.role}). Logout and sign in with a guard account.</p>
        <button onClick={logout} style={btnStyle(true)}>Logout</button>
      </div>
    );
  }

  const isCurfew = dashboard?.system_status?.is_curfew_active;

  return (
    <div style={{ border: '2px solid #000000', padding: '20px', background: '#FFFFFF', color: '#000000' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #000000', paddingBottom: '10px' }}>
        <div>
          <h2 style={{ margin: 0 }}>Security Guard Console: {student.name}</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px' }}>Gate: <b>{dashboard?.guard?.gate_location || 'Main Gate 1'}</b> | Status: <b>{isCurfew ? '🔴 8:30 PM Curfew Active (Entries Flagged Late)' : '🟢 Normal Hours'}</b></p>
        </div>
        <button onClick={logout} style={btnStyle(true)}>Logout</button>
      </div>

      <div style={{ display: 'flex', gap: '8px', margin: '15px 0' }}>
        {[['scan', 'Scan Pass'], ['movements', 'Gate Movements'], ['late', 'Curfew Violations']].map(([key, label]) => (
          <button key={key} onClick={() => setActiveTab(key)} style={btnStyle(activeTab === key)}>{label}</button>
        ))}
      </div>

      {actionMessage && <p style={{ fontWeight: 'bold', color: '#15803d' }}>{actionMessage}</p>}

      {activeTab === 'scan' && (
        <div>
          <h3>Digital Pass Scanner</h3>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
            {!cameraActive ? (
              <button type="button" onClick={startCamera} style={{ ...btnStyle(true), background: '#10b981', borderColor: '#10b981' }}>
                📷 Turn On Camera Scanner
              </button>
            ) : (
              <button type="button" onClick={stopCamera} style={{ ...btnStyle(true), background: '#dc2626', borderColor: '#dc2626' }}>
                🛑 Stop Camera
              </button>
            )}
            <button type="button" onClick={() => {
              setQrInput('http://localhost:5000/verify-pass?data=DEMO');
              setVerifyResult({
                valid: true,
                isLate: false,
                payload: { passType: 'ENTRY', gateLocation: 'Main Gate 1' },
                student: { name: 'Naman Bansal', roll_no: '1024170407', hostel_block: 'Hostel J', room_number: '213' }
              });
            }} style={btnStyle(false)}>⚡ Test Demo Student Pass</button>
          </div>

          {cameraActive && (
            <div style={{ textAlign: 'center', marginBottom: '15px', border: '2px solid #10b981', padding: '10px', background: '#F0FDF4' }}>
              <div id="guard-camera-viewfinder-vite" style={{ width: '100%', maxWidth: '320px', minHeight: '240px', margin: '0 auto', background: '#000' }}></div>
              <p style={{ fontSize: '12px', margin: '6px 0 0', color: '#047857' }}>Aim camera at student QR code</p>
            </div>
          )}

          <form onSubmit={handleVerify} style={{ marginBottom: '15px' }}>
            <textarea
              style={{ width: '100%', padding: '8px', border: '2px solid #000000', fontFamily: 'monospace' }}
              rows="3"
              placeholder="Or paste QR payload / verification URL manually..."
              value={qrInput}
              onChange={e => setQrInput(e.target.value)}
            />
            <div style={{ marginTop: '8px' }}>
              <button type="submit" style={btnStyle(true)}>Verify Pasted Pass</button>
            </div>
          </form>

          {verifyResult && (
            <div style={{ border: `2px solid ${verifyResult.valid ? '#15803d' : '#dc2626'}`, padding: '15px', background: '#F8F9FA' }}>
              <h4 style={{ margin: '0 0 10px', color: verifyResult.valid ? '#15803d' : '#dc2626' }}>
                {verifyResult.valid ? '🟢 VALID PASS' : '🔴 INVALID PASS'} {verifyResult.isLate ? '(⚠️ LATE CURFEW VIOLATION)' : ''}
              </h4>
              <p>Student: <b>{verifyResult.student?.name} ({verifyResult.student?.roll_no})</b></p>
              <p>Hostel & Room: <b>{verifyResult.student?.hostel_block}, Room {verifyResult.student?.room_number}</b></p>
              <p>Pass Direction: <b>{verifyResult.payload?.passType}</b></p>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button onClick={() => handleRecord('ENTRY')} style={{ ...btnStyle(true), background: '#15803d' }}>Allow & Log Entry</button>
                <button onClick={() => handleRecord('EXIT')} style={{ ...btnStyle(true), background: '#0284c7' }}>Allow & Log Exit</button>
                <button onClick={() => setVerifyResult(null)} style={{ ...btnStyle(false), borderColor: '#dc2626', color: '#dc2626' }}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'movements' && (
        <div>
          <h3>Recent Gate Movements</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#F1F5F9', textAlign: 'left', borderBottom: '2px solid #000000' }}>
                <th style={{ padding: '8px' }}>#</th>
                <th style={{ padding: '8px' }}>Student</th>
                <th style={{ padding: '8px' }}>Roll</th>
                <th style={{ padding: '8px' }}>Type</th>
                <th style={{ padding: '8px' }}>Time</th>
                <th style={{ padding: '8px' }}>Curfew Status</th>
                <th style={{ padding: '8px' }}>Guard</th>
              </tr>
            </thead>
            <tbody>
              {movements.map(m => (
                <tr key={m.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                  <td style={{ padding: '8px' }}>{m.id}</td>
                  <td style={{ padding: '8px', fontWeight: 'bold' }}>{m.student_name || 'Naman Bansal'}</td>
                  <td style={{ padding: '8px' }}>{m.roll_no}</td>
                  <td style={{ padding: '8px', fontWeight: 'bold' }}>{m.movement_type}</td>
                  <td style={{ padding: '8px' }}>{new Date(m.scanned_at).toLocaleTimeString()}</td>
                  <td style={{ padding: '8px' }}>{m.is_late ? `🔴 LATE (+${m.late_minutes}m)` : '🟢 On Time'}</td>
                  <td style={{ padding: '8px' }}>{m.scanned_by_guard}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'late' && (
        <div>
          <h3 style={{ color: '#dc2626' }}>Curfew Late Violations Report</h3>
          <p>List of students entering campus after 8:30 PM cutoff:</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#FEF2F2', textAlign: 'left', borderBottom: '2px solid #dc2626' }}>
                <th style={{ padding: '8px' }}>Roll No</th>
                <th style={{ padding: '8px' }}>Name</th>
                <th style={{ padding: '8px' }}>Hostel</th>
                <th style={{ padding: '8px' }}>Minutes Late</th>
                <th style={{ padding: '8px' }}>Guard</th>
              </tr>
            </thead>
            <tbody>
              {movements.filter(m => m.is_late).map(m => (
                <tr key={m.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                  <td style={{ padding: '8px', fontWeight: 'bold' }}>{m.roll_no}</td>
                  <td style={{ padding: '8px' }}>{m.student_name || 'Naman Bansal'}</td>
                  <td style={{ padding: '8px' }}>{m.hostel_block}</td>
                  <td style={{ padding: '8px', color: '#dc2626', fontWeight: 'bold' }}>+{m.late_minutes} mins</td>
                  <td style={{ padding: '8px' }}>{m.scanned_by_guard}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
function AdminPage() {
  const { student, loading, logout } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('gate-passes');

  if (loading) return <div>Loading...</div>;
  if (!student) return <StudentLogin title="Warden / Admin Login" defaultEmail="warden@campusedge.edu" defaultPassword="admin123" />;
  if (student.role !== 'admin') {
    return (
      <div style={{ border: '2px solid #000000', padding: '20px', background: '#FFFFFF', color: '#000000' }}>
        <h2 style={{ marginTop: 0 }}>Admin Access Only</h2>
        <p>You are logged in as <b>{student.name}</b> (student). Logout and sign in with a warden account.</p>
        <button onClick={logout} style={btnStyle(true)}>Logout</button>
      </div>
    );
  }

  return (
    <div style={{ border: '2px solid #000000', padding: '20px', background: '#FFFFFF', color: '#000000' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #000000', paddingBottom: '10px' }}>
        <h2 style={{ margin: 0 }}>Admin Dashboard: {student.name}</h2>
        <button onClick={logout} style={btnStyle(true)}>Logout</button>
      </div>
      <div style={{ display: 'flex', gap: '8px', margin: '15px 0' }}>
        {[['gate-passes', 'Gate Passes'], ['mess-qr', 'Mess QR']].map(([key, label]) => (
          <button key={key} onClick={() => setActiveTab(key)} style={btnStyle(activeTab === key)}>{label}</button>
        ))}
      </div>
      {activeTab === 'gate-passes' && <AdminGatePassTab />}
      {activeTab === 'mess-qr' && <AdminMessQrTab />}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '1000px', margin: '0 auto', background: '#FFFFFF', color: '#000000' }}>
          <nav style={{ marginBottom: '20px', borderBottom: '2px solid #000000', paddingBottom: '10px' }}>
            <Link to="/" style={{ marginRight: '15px', fontWeight: 'bold', color: '#000000' }}>Home</Link>
            <Link to="/student" style={{ marginRight: '15px', fontWeight: 'bold', color: '#000000' }}>Student Portal</Link>
            <Link to="/admin" style={{ marginRight: '15px', fontWeight: 'bold', color: '#000000' }}>Admin Dashboard</Link>
            <Link to="/guard" style={{ fontWeight: 'bold', color: '#047857' }}>Guard Portal</Link>
          </nav>

          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/student" element={<StudentPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/guard" element={<GuardPage />} />
            <Route path="/verify-pass" element={<PassVerificationPage />} />
            <Route path="/mess-scan" element={<MessScanPage />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
