# 🏰 CampusEDGE – Unified Smart Hostel Management System

[![React](https://img.shields.io/badge/React-18.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Vite](https://img.shields.io/badge/Vite-Build%20Tool-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

**CampusEDGE** is a full-stack smart hostel management platform designed to automate room allotment, gate security, maintenance tracking, and daily student life. It eliminates paper-based processing and manual errors using a **fair CGPA-weighted allotment wizard**, **HMAC-SHA256 signed dynamic QR gate passes**, **concurrency-safe PostgreSQL transaction locking**, and **multi-role access control**. Built end-to-end with **TypeScript** for robust type safety.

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
📑 Table of Contents⚡ Quick Start📖 Detailed Local Setup Guide1. Prerequisites2. Clone the Repository3. Database Setup (PostgreSQL)4. Backend Configuration & Setup5. Frontend Setup🌟 Key Features & Architecture👥 Role-Based Access Control (RBAC)🏗️ Project Structure🛡️ Security & Verification Infrastructure🛠️ Tech Stack📄 License & Roadmap📖 Detailed Local Setup Guide1. PrerequisitesMake sure the following dependencies are installed on your machine:ToolRecommended VersionDownload / GuideNode.jsv18.x or highernodejs.orgnpmv9.x or higherIncluded with Node.jsPostgreSQL14.x or higherpostgresql.orgGitLatestgit-scm.com2. Clone the RepositoryBashgit clone [https://github.com/YourOrg/CampusEDGE.git](https://github.com/YourOrg/CampusEDGE.git)
cd CampusEDGE
3. Database Setup (PostgreSQL)Launch your PostgreSQL terminal (psql) or a GUI tool like pgAdmin / DBeaver.Create a fresh PostgreSQL database and initialize the schema:SQLCREATE DATABASE campusedge;
\c campusedge
\i schema.sql
4. Backend Configuration & SetupNavigate to the backend directory:Bashcd backend
Install dependencies:Bashnpm install
Create a .env file in the backend directory:Code snippetPORT=5000
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/campusedge
JWT_SECRET=your_jwt_secret_key
HMAC_SECRET=your_hmac_secret_key
Start the Node/TypeScript Express backend server:Bashnpm run dev
5. Frontend SetupOpen a new terminal tab and navigate to the frontend directory:Bashcd frontend
Install dependencies:Bashnpm install
Start the Vite React development server:Bashnpm run dev
Access the React application at http://localhost:5173.🌟 Key Features & ArchitectureCode snippetgraph TD
    Student[🎓 Student] -->|Generates Pass Request| PassEngine[🔑 HMAC Gate Pass Engine]
    PassEngine -->|HMAC-SHA256 Token 5-Min Window| QR[🔄 Dynamic QR Code]
    Guard[🛡️ Security Guard] -->|Scans QR via Camera| Validate{🛡️ Server Verification}
    Validate -->|1. HMAC Signature Valid?| CheckTime[⏰ 5-Min Window Check]
    Validate -->|2. Check Curfew Status| CheckCurfew[🌙 8:30 PM Curfew Rule]
    Validate -->|3. Log Scan Metadata| LogEntry[📊 Log Guard ID & Timestamp]
    CheckTime & CheckCurfew & LogEntry -->|Passed| GrantAccess[✅ Gate Entry/Exit Approved]
    CheckTime & CheckCurfew & LogEntry -->|Failed| DenyAccess[❌ Access Flagged & Denied]
    GrantAccess --> DB[(🗄️ PostgreSQL Database)]
    DenyAccess --> DB
🧮 1. Fair CGPA-Weighted Allotment WizardEnables student groups (up to 4 members) to rank room preferences.  Processes allocations sorted by average group CGPA.  Prevents race conditions and double-booking using PostgreSQL FOR UPDATE row-level locks.  🔑 2. Secure HMAC Dynamic QR Gate PassesProduces cryptographically signed HMAC-SHA256 QR passes valid for 5-minute windows.  Supports dynamic Exit/Re-entry status toggles and auto-enforces an 8:30 PM curfew window.  ⭐ 3. Transparent Room Reviews & Daily Life SuiteOutgoing residents rate room conditions (1–5 stars) and upload real photos for incoming students.  Consolidated student utilities including maintenance complaint tracking, mess credit balance, and fee receipts.  👥 Role-Based Access Control (RBAC)RoleKey Capabilities👑 Super AdminControls hostel/room inventory, runs CGPA-weighted allotment, reviews requests, and monitors global statistics.  🏨 CaretakerApproves late-night permits, monitors block-specific gate passes, manages local complaints, and moderates room reviews.  🛡️ Security GuardScans HMAC QR passes, verifies cryptographic signatures, enforces 8:30 PM curfew, and logs scan metadata.  🎓 StudentSubmits CGPA group allotment preferences, generates dynamic gate passes, checks mess credits, and files maintenance tickets.  🏗️ Project StructurePlaintextCampusEDGE/
├── backend/
│   ├── src/
│   │   ├── config/         # PostgreSQL connection pool settings (pg)
│   │   ├── controllers/    # Route logic & type handlers
│   │   ├── middleware/     # JWT verification & RBAC access guards
│   │   ├── routes/         # REST API endpoint definitions
│   │   ├── utils/          # HMAC-SHA256 generator & signature validator
│   │   └── server.ts       # Express server entrypoint & middleware setup
│   ├── schema.sql          # Normalized PostgreSQL database schema definitions
│   └── tsconfig.json       # TypeScript compiler settings for backend
└── frontend/
    ├── src/
    │   ├── assets/         # Static visual design assets
    │   ├── components/     # Shared UI components & layouts
    │   ├── context/        # Global Auth & state context providers
    │   ├── pages/          # React view pages (Student, Admin, Caretaker, Guard)
    │   ├── router/         # react-router-dom with protected guards
    │   ├── services/       # Typed API client modules (Axios/Fetch)
    │   ├── types/          # Shared TypeScript interfaces & types
    │   └── main.tsx        # React DOM entrypoint
    ├── index.html          # HTML template
    ├── tsconfig.json       # Frontend TypeScript configuration
    └── vite.config.ts      # Vite dev server configuration
🛡️ Security & Verification InfrastructureToken Auth: Stateless JSON Web Tokens (JWT) for secure user authentication.  Database Concurrency Isolation: PostgreSQL transaction isolation using FOR UPDATE prevents concurrent over-allocation of room blocks.  Tamper-Proof Gate Passes: Pass payloads contain student identity data, timestamp, and an HMAC-SHA256 signature.  🛠️ Tech StackFrontend: React 18, TypeScript, Vite, React Router DOM  Backend: Node.js, Express.js, TypeScript  Database: PostgreSQL (pg pool)  Security & Auth: Cryptographic HMAC-SHA256 hashing, JSON Web Tokens (jsonwebtoken)  📄 License & RoadmapLicense: Distributed under the MIT License.Roadmap (Sprint 4):Single-use pass invalidation (Anti-Replay protection).  Shared HMAC Visitor Pass extension[cite: 1].Modules for expanded Complaints & Holiday management[cite: 1].
