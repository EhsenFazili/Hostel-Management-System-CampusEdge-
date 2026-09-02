import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';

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

function StudentLogin() {
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState('naman@campusedge.edu');
  const [password, setPassword] = useState('student123');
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
      <h3 style={{ marginTop: 0, color: '#000000' }}>Student Portal Login</h3>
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
        {['dashboard', 'qr-pass', 'visitor-pass', 'mess-wallet', 'notices', 'bills', 'vacation', 'holidays', 'complaints', 'movements'].map(t => (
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

function HomePage() { return <div style={{ border: '2px solid #000000', padding: '20px', background: '#FFFFFF', color: '#000000' }}><h2 style={{ color: '#000000' }}>CampusEDGE Hostel Allotment System</h2></div>; }
function AdminPage() { return <div style={{ border: '2px solid #000000', padding: '20px', background: '#FFFFFF', color: '#000000' }}><h2 style={{ color: '#000000' }}>Admin Occupancy Tracking</h2></div>; }

function App() {
  return (
    <AuthProvider>
      <Router>
        <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '1000px', margin: '0 auto', background: '#FFFFFF', color: '#000000' }}>
          <nav style={{ marginBottom: '20px', borderBottom: '2px solid #000000', paddingBottom: '10px' }}>
            <Link to="/" style={{ marginRight: '15px', fontWeight: 'bold', color: '#000000' }}>Home</Link>
            <Link to="/student" style={{ marginRight: '15px', fontWeight: 'bold', color: '#000000' }}>Student Portal</Link>
            <Link to="/admin" style={{ fontWeight: 'bold', color: '#000000' }}>Admin Dashboard</Link>
          </nav>

          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/student" element={<StudentPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/verify-pass" element={<PassVerificationPage />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
