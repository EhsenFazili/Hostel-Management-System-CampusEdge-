import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';

function App() {
  return (
    <Router>
      <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
        <nav style={{ marginBottom: '20px', display: 'flex', gap: '15px' }}>
          <Link to="/">Home</Link>
          <Link to="/student">Student Portal</Link>
          <Link to="/admin">Admin Dashboard</Link>
        </nav>
        
        <Routes>
          <Route path="/" element={<h2>Welcome to CampusEDGE</h2>} />
          <Route path="/student" element={<h2>Student Room Allocation</h2>} />
          <Route path="/admin" element={<h2>Admin Occupancy Tracking</h2>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;