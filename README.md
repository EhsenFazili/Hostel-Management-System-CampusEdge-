Here is your **`README.md`** file, formatted as plain raw text inside a single code box. You can click the **Copy code** button in the top-right corner of the box below to grab the entire unbroken file at once:

```markdown
# 🏰 CampusEDGE – Unified Smart Hostel Management System

[![React](https://img.shields.io/badge/React-18.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![MySQL](https://img.shields.io/badge/MySQL-Database-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com)
[![Vite](https://img.shields.io/badge/Vite-Build%20Tool-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

**CampusEDGE** is a full-stack smart hostel management platform designed to automate room allotment, gate security, maintenance tracking, and daily student life[cite: 1]. It eliminates paper-based processing and manual errors using a **fair CGPA-weighted allotment wizard**, **HMAC-SHA256 signed dynamic QR gate passes**, **concurrency-safe transaction locking**, and **multi-role access control**[cite: 1].

---

## ⚡ Quick Start: How to Clone and Run Locally (TL;DR)

Get up and running locally with these steps:

```bash
# 1. Clone the repository
git clone [https://github.com/YourOrg/CampusEDGE.git](https://github.com/YourOrg/CampusEDGE.git)

# 2. Setup and run Backend
cd CampusEDGE/backend
npm install
npm run dev

# 3. Setup and run Frontend (in a new terminal)
cd ../frontend
npm install
npm run dev

```

---

## 📑 Table of Contents

* [⚡ Quick Start](https://www.google.com/search?q=%23-quick-start-how-to-clone-and-run-locally-tldr)
* [📖 Detailed Local Setup Guide](https://www.google.com/search?q=%23-detailed-local-setup-guide)
* [1. Prerequisites](https://www.google.com/search?q=%231-prerequisites)
* [2. Clone the Repository](https://www.google.com/search?q=%232-clone-the-repository)
* [3. Database Setup](https://www.google.com/search?q=%233-database-setup)
* [4. Backend Configuration & Setup](https://www.google.com/search?q=%234-backend-configuration--setup)
* [5. Frontend Setup](https://www.google.com/search?q=%235-frontend-setup)


* [🌟 Key Features & Architecture](https://www.google.com/search?q=%23-key-features--architecture)
* [👥 Role-Based Access Control (RBAC)](https://www.google.com/search?q=%23-role-based-access-control-rbac)
* [🏗️ Project Structure](https://www.google.com/search?q=%23%EF%B8%8F-project-structure)
* [🛡️ Security & Verification Infrastructure](https://www.google.com/search?q=%23%EF%B8%8F-security--verification-infrastructure)
* [🛠️ Tech Stack](https://www.google.com/search?q=%23%EF%B8%8F-tech-stack)
* [📄 License & Roadmap](https://www.google.com/search?q=%23-license--roadmap)

---

## 📖 Detailed Local Setup Guide

### 1. Prerequisites

Make sure the following dependencies are installed on your machine:

| Tool | Recommended Version | Download / Guide |
| --- | --- | --- |
| **Node.js** | `v18.x` or higher | [nodejs.org](https://nodejs.org) |
| **npm** | `v9.x` or higher | Included with Node.js |
| **MySQL Server** | `8.0` or higher | [mysql.com](https://www.mysql.com) |
| **Git** | Latest | [git-scm.com](https://www.google.com/search?q=https://git-scm.com) |

---

### 2. Clone the Repository

```bash
git clone [https://github.com/YourOrg/CampusEDGE.git](https://github.com/YourOrg/CampusEDGE.git)
cd CampusEDGE

```

---

### 3. Database Setup

1. Launch your MySQL client or CLI.
2. Create a fresh database and apply the initial schema:

```sql
CREATE DATABASE campusedge;
USE campusedge;
SOURCE schema.sql;

```

---

### 4. Backend Configuration & Setup

1. Navigate to the `backend` directory:
```bash
cd backend

```


2. Install dependencies:
```bash
npm install

```


3. Create a `.env` file in the `backend` directory:
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=campusedge
JWT_SECRET=your_jwt_secret_key
HMAC_SECRET=your_hmac_secret_key

```


4. Start the Express backend server:
```bash
npm run dev

```



---

### 5. Frontend Setup

1. Open a new terminal tab and navigate to the `frontend` directory:
```bash
cd frontend

```


2. Install dependencies:
```bash
npm install

```


3. Start the Vite development server:
```bash
npm run dev

```


4. Access the React app at `http://localhost:5173`.

---

## 🌟 Key Features & Architecture

```mermaid
graph TD
    Student[🎓 Student] -->|Generates Pass Request| PassEngine[🔑 HMAC Gate Pass Engine]
    PassEngine -->|HMAC-SHA256 Token 5-Min Window| QR[🔄 Dynamic QR Code]
    Guard[🛡️ Security Guard] -->|Scans QR via Camera| Validate{🛡️ Server Verification}
    Validate -->|1. HMAC Signature Valid?| CheckTime[⏰ 5-Min Window Check]
    Validate -->|2. Check Curfew Status| CheckCurfew[🌙 8:30 PM Curfew Rule]
    Validate -->|3. Log Scan Metadata| LogEntry[📊 Log Guard ID & Timestamp]
    CheckTime & CheckCurfew & LogEntry -->|Passed| GrantAccess[✅ Gate Entry/Exit Approved]
    CheckTime & CheckCurfew & LogEntry -->|Failed| DenyAccess[❌ Access Flagged & Denied]
    GrantAccess --> DB[(🗄️ MySQL Database)]
    DenyAccess --> DB

```

### 🧮 1. Fair CGPA-Weighted Allotment Wizard

* Enables student groups (up to 4 members) to rank room preferences.


* Processes allocations sorted by average group CGPA.


* Prevents race conditions and double-booking using MySQL `SELECT ... FOR UPDATE` row locks.



### 🔑 2. Secure HMAC Dynamic QR Gate Passes

* Produces cryptographically signed `HMAC-SHA256` QR passes valid for 5-minute windows.


* Supports dynamic Exit/Re-entry status toggles and auto-enforces an 8:30 PM curfew window.



### ⭐ 3. Transparent Room Reviews & Daily Life Suite

* Outgoing residents rate room conditions (1–5 stars) and upload real photos for incoming students.


* Consolidated student utilities including maintenance complaint tracking, mess credit balance, and fee receipts.



---

## 👥 Role-Based Access Control (RBAC)

| Role | Key Capabilities |
| --- | --- |
| **👑 Super Admin** | Controls hostel/room inventory, runs CGPA-weighted allotment, reviews requests, and monitors global statistics.

 |
| **🏨 Caretaker** | Approves late-night permits, monitors block-specific gate passes, manages local complaints, and moderates room reviews.

 |
| **🛡️ Security Guard** | Scans HMAC QR passes, verifies cryptographic signatures, enforces 8:30 PM curfew, and logs scan metadata.

 |
| **🎓 Student** | Submits CGPA group allotment preferences, generates dynamic gate passes, checks mess credits, and files maintenance tickets.

 |

---

## 🏗️ Project Structure

```text
CampusEDGE/
├── backend/
│   ├── config/             # Connection pool settings (mysql2)
│   ├── controllers/        # Route logic (Auth, Allotment, GatePass, Complaints)
│   ├── middleware/         # JWT verification & RBAC access guards
│   ├── routes/             # REST API endpoint definitions
│   ├── utils/              # HMAC-SHA256 generator & signature validator
│   ├── schema.sql          # Normalized MySQL database schema definitions
│   └── server.js           # Express server entrypoint & middleware setup
└── frontend/
    ├── src/
    │   ├── assets/         # Static visual design assets
    │   ├── components/     # Shared UI elements, Navbar, and Modals
    │   ├── context/        # Global Auth & State context providers
    │   ├── pages/          # View pages (Student, Admin, Caretaker, Guard dashboards)
    │   ├── router/         # react-router-dom configuration with protected guards
    │   ├── services/       # API integration client modules (Axios/Fetch)
    │   └── main.jsx        # React DOM entrypoint
    ├── index.html          # HTML template
    └── vite.config.js      # Vite dev server & bundling rules

```

---

## 🛡️ Security & Verification Infrastructure

* **Token Auth:** Stateless JSON Web Tokens (JWT) for user authentication.


* **Database Isolation:** Database transaction isolation using `SELECT ... FOR UPDATE` prevents concurrent over-allocation of room blocks.


* **Tamper-Proof Gate Passes:** Pass payloads contain student identity data, timestamp, and an HMAC-SHA256 signature.



---

## 🛠️ Tech Stack

* **Frontend:** [React 18](https://react.dev), [Vite](https://vitejs.dev), [React Router DOM](https://www.google.com/search?q=https://reactrouter.com)

* **Backend:** [Node.js](https://nodejs.org), [Express.js](https://www.google.com/search?q=https://expressjs.com)

* **Database:** [MySQL](https://www.mysql.com) with [`mysql2`](https://www.google.com/search?q=https://github.com/sidorares/node-mysql2) pooling


* **Security & Auth:** Cryptographic `HMAC-SHA256` hashing and `jsonwebtoken`


---

## 📄 License & Roadmap

* **License:** Distributed under the MIT License.
* **Roadmap (Sprint 4):**
* Single-use pass invalidation (Anti-Replay protection).


* Shared HMAC Visitor Pass extension.


* Modules for expanded Complaints & Holiday management.





```

```
