# 🏰 CampusEDGE – Unified Smart Hostel Management System

![React](https://img.shields.io/badge/React-18.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Build%20Tool-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

> **Room allotment, gate security, and daily hostel life — unified in one full-stack platform.**

CampusEDGE is a full-stack smart hostel management platform designed to digitize room allotment, gate security, maintenance, and everyday hostel operations.

The platform replaces paper-based workflows with a centralized, role-based system featuring **CGPA-weighted room allotment, HMAC-SHA256 signed dynamic QR gate passes, concurrency-safe PostgreSQL transactions, movement logging, and multi-role access control.**

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [User Roles](#-user-roles)
- [System Architecture](#-system-architecture)
- [Security Architecture](#-security-architecture)
- [Tech Stack](#️-tech-stack)
- [Project Structure](#-project-structure)
- [Database Model](#️-database-model)
- [Quick Start](#-quick-start)
- [Detailed Setup](#-detailed-setup)
- [Environment Variables](#️-environment-variables)
- [Development Roadmap](#-development-roadmap)
- [Team](#-team)
- [License](#-license)

---

## 📌 Overview

Traditional hostel management often relies on spreadsheets, paper forms, messaging groups, and manual verification.

CampusEDGE provides a unified digital platform for the hostel lifecycle — from room application and allotment to gate movement and post-stay room reviews.

### Problems Addressed

- 📋 Manual and inconsistent room allotment
- 🔓 Easily forged or reused physical gate passes
- 🧰 Scattered maintenance complaints
- 🧾 Lack of centralized notices and fee information
- 🏚️ No visibility into room conditions before allotment
- 📊 Limited accountability for hostel movement and complaints

---

## 🚀 Key Features

### 🧮 1. CGPA-Weighted Room Allotment

Students can create groups of up to four members and submit ranked hostel/room preferences.

The allocation engine:

1. Accepts student/group preferences.
2. Calculates the average group CGPA.
3. Processes groups according to the allotment rules.
4. Matches available rooms with submitted preferences.
5. Uses PostgreSQL transactions and row-level locking to prevent concurrent allocation conflicts.

### 🔐 2. HMAC-SHA256 Dynamic QR Gate Passes

CampusEDGE replaces paper gate passes with dynamically generated QR passes.

Each pass can contain:

- Student identity
- Roll number
- Name
- Email
- Timestamp
- Pass status

The payload is cryptographically signed using **HMAC-SHA256**.

Passes are designed around a **5-minute validity window** to reduce the risk of stale or copied passes.

The system also supports:

- Exit/re-entry status
- Countdown expiry
- One-click refresh
- Server-side signature verification
- Curfew enforcement

### 🛡️ 3. Guard Scan Verification

Security guards have a dedicated QR scanning workflow.

Every scan is verified server-side before access is granted.

The verification flow checks:

- HMAC signature
- Pass timestamp
- Pass status
- Curfew conditions
- Student identity
- Guard identity

Scan metadata is logged to create an auditable history of hostel movement.

### 🌙 4. Curfew Enforcement

CampusEDGE incorporates hostel curfew rules into gate verification.

The current system uses an **8:30 PM curfew rule** as part of the gate-pass validation workflow.

### 📊 5. Movement Logging

The system maintains a digital record of hostel gate activity.

Movement records can include:

- Student identity
- Guard identity
- Entry/exit status
- Timestamp
- Gate pass information
- Verification result

### ⭐ 6. Past-Resident Room Reviews

Outgoing residents can provide information for future students.

Students can:

- Rate room conditions from 1–5 stars
- Upload real room photographs
- Add room notes
- Share useful information with incoming residents

### 🧰 7. Maintenance Complaints

Students can digitally raise and track maintenance complaints instead of relying on paper registers or messaging groups.

The platform supports:

- Complaint creation
- Complaint tracking
- Status updates
- Caretaker management
- Block-specific complaint queues

### 🧾 8. Daily-Life Dashboard

The student dashboard brings common hostel utilities into one place:

- 📢 Notices
- 🧰 Maintenance complaints
- 💳 Mess credit information
- 🧾 Fee receipts
- 🔑 Gate passes
- 🏠 Room information

---

## 👥 User Roles

| Role | Capabilities |
|------|--------------|
| 👑 **Super Admin** | Manage rooms and blocks, run allotment, review applications, view hostel-wide statistics |
| 🏨 **Caretaker** | Approve late-night permits, review gate passes, manage complaints, moderate room reviews |
| 🛡️ **Security Guard** | Scan QR passes, verify signatures, enforce curfew rules, log movement |
| 🎓 **Student** | Submit room preferences, generate gate passes, view mess credits, access receipts, raise complaints |

---

## 🏗️ System Architecture

```text
                    ┌─────────────────────┐
                    │      React App      │
                    │ Student/Admin/      │
                    │ Caretaker/Guard UI  │
                    └──────────┬──────────┘
                               │
                               │ REST API
                               ▼
                    ┌─────────────────────┐
                    │   Node.js + Express │
                    │                     │
                    │ Auth / RBAC         │
                    │ Allotment           │
                    │ Gate Pass           │
                    │ Complaints          │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │     PostgreSQL      │
                    │                     │
                    │ Users               │
                    │ Rooms               │
                    │ Applications        │
                    │ GatePasses           │
                    │ MovementLogs        │
                    │ Complaints          │
                    │ Reviews             │
                    └─────────────────────┘
```

### Gate Pass Flow

```text
Student
   │
   ▼
Generate Pass
   │
   ▼
HMAC-SHA256 Signing
   │
   ▼
Dynamic QR Code
   │
   ▼
Guard Scans QR
   │
   ▼
Server Verification
   │
   ├── Signature Valid?
   ├── Pass Within Valid Window?
   ├── Curfew Rules Satisfied?
   └── Pass Status Valid?
   │
   ▼
Allow / Deny Access
   │
   ▼
Movement Log
```

---

## 🔒 Security Architecture

### JWT Authentication

JSON Web Tokens are used for authenticated API requests.

Protected routes verify the user's authentication token before allowing access to protected resources.

### Role-Based Access Control

Role-based middleware ensures users can only access functionality available to their assigned role.

```text
Student
   │
   ├── Student Dashboard ✓
   ├── Generate Gate Pass ✓
   └── Admin Dashboard ✗

Security Guard
   │
   ├── QR Verification ✓
   ├── Movement Logs ✓
   └── Room Allocation ✗
```

### HMAC-SHA256 Gate Pass Security

Gate pass payloads are cryptographically signed using HMAC-SHA256.

```text
Payload
   +
Secret Key
   │
   ▼
HMAC-SHA256
   │
   ▼
Digital Signature
```

During verification, the server recomputes the signature and compares it with the signature contained in the pass.

This prevents unauthorized modification of pass data without access to the server-side secret.

### PostgreSQL Transaction Safety

Room allocation uses PostgreSQL transactions and row-level locking.

Conceptually:

```sql
SELECT *
FROM rooms
WHERE id = $1
FOR UPDATE;
```

The row remains locked for the relevant transaction so concurrent allocation processes cannot safely allocate the same room at the same time.

---

## 🛠️ Tech Stack

### Frontend

- **React 18**
- **TypeScript**
- **JavaScript (ES6+)**
- **Vite**
- **React Router**
- REST API integration

### Backend

- **Node.js**
- **Express.js**
- **TypeScript / JavaScript**
- JWT authentication
- REST APIs

### Database

- **PostgreSQL**
- Relational database design
- Foreign-key constraints
- Transactions
- Row-level locking

### Security

- **JWT**
- **HMAC-SHA256**
- Role-Based Access Control
- Server-side QR verification
- Transaction-safe room allocation

---

## 📁 Project Structure

```text
CampusEDGE/
│
├── README.md
├── LICENSE
├── .gitignore
├── .env.example
│
├── docs/
│   ├── architecture.md
│   ├── database.md
│   ├── api.md
│   ├── security.md
│   └── images/
│       ├── dashboard.png
│       ├── allotment.png
│       ├── gate-pass.png
│       ├── guard-scan.png
│       └── architecture.png
│
├── backend/
│   ├── package.json
│   ├── schema.sql
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── utils/
│       └── server.ts
│
└── frontend/
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── assets/
        ├── components/
        ├── context/
        ├── pages/
        ├── router/
        ├── services/
        └── main.tsx
```

> Update the structure above if your actual repository uses different filenames or directories.

---

## 🗄️ Database Model

CampusEDGE uses PostgreSQL as its relational database.

### Core Entities

| Entity | Purpose |
|--------|---------|
| `Users` | Student, guard, caretaker, and admin accounts |
| `Rooms` | Hostel room inventory and availability |
| `Applications` | Student/group room preferences |
| `GatePasses` | Signed dynamic QR gate passes |
| `MovementLogs` | Entry/exit audit history |
| `Complaints` | Hostel maintenance requests |
| `Reviews` | Room ratings, photos, and resident feedback |

### Entity Relationship Overview

```text
Users
  │
  ├──────── Applications
  │              │
  │              ▼
  │            Rooms
  │
  ├──────── GatePasses
  │              │
  │              ▼
  │         MovementLogs
  │
  └──────── Complaints

Rooms
  │
  └──────── Reviews
```

---

## ⚡ Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/YourOrg/CampusEDGE.git
cd CampusEDGE
```

### 2. Setup Backend

```bash
cd backend
npm install
npm run dev
```

### 3. Setup Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend:

```text
http://localhost:5173
```

Backend:

```text
http://localhost:5000
```

---

## 📖 Detailed Setup

### 1. Prerequisites

Install:

- Node.js 18+
- npm 9+
- PostgreSQL 14+
- Git

### 2. Create Database

Create the PostgreSQL database:

```sql
CREATE DATABASE campusedge;
```

Connect to it:

```bash
psql -U postgres -d campusedge
```

If the project uses a SQL schema file:

```bash
psql -U postgres -d campusedge -f schema.sql
```

### 3. Backend

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory.

Then start the development server:

```bash
npm run dev
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the URL provided by Vite, typically:

```text
http://localhost:5173
```

---

## ⚙️ Environment Variables

Create:

```text
backend/.env
```

Example:

```env
PORT=5000

DATABASE_URL=postgresql://postgres:your_password@localhost:5432/campusedge

JWT_SECRET=your_jwt_secret_key
HMAC_SECRET=your_hmac_secret_key
```

### Environment Variable Reference

| Variable | Description |
|----------|-------------|
| `PORT` | Backend server port |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used for JWT authentication |
| `HMAC_SECRET` | Secret used for HMAC-SHA256 gate pass signing |

> **Never commit `.env` files or production secrets to GitHub.**

---

## 🔄 Application Lifecycle

```text
Room Application
       │
       ▼
Preference Submission
       │
       ▼
CGPA-Based Allocation
       │
       ▼
Room Assignment
       │
       ▼
Hostel Stay
       │
       ├───────────────┐
       │               │
       ▼               ▼
Gate Pass         Maintenance
       │               │
       ▼               ▼
Movement Logs     Complaints
       │
       ▼
Move-Out
       │
       ▼
Room Review
```

---

## 🚀 Development Roadmap

### Sprint 1 — Foundation

- Git repository setup
- Branching strategy
- React + Vite SPA
- Express API
- PostgreSQL schema
- Database connection
- Initial Student/Admin views

### Sprint 2 — Authentication & Allocation

- JWT authentication
- Protected routes
- Role-based access control
- Student preference form
- Admin application dashboard
- CGPA-weighted allocation
- PostgreSQL transaction locking

### Sprint 3 — Gate Pass System

- HMAC-SHA256 pass payload
- Dynamic QR rendering
- Exit/re-entry toggle
- Countdown expiry
- Server-side signature verification
- Guard scanning interface
- Movement logging

### Sprint 4 — Hardening & Expansion

- 🔁 Single-use pass invalidation
- 🧭 Visitor Pass module
- 🧾 Expanded complaints module
- 📅 Holidays module
- Additional security hardening

---

## 📚 Documentation

For larger projects, additional technical documentation can be maintained in the `docs/` directory:

- [Architecture](./docs/architecture.md)
- [Database Design](./docs/database.md)
- [API Documentation](./docs/api.md)
- [Security](./docs/security.md)

---

## 👨‍💻 Team

**CampusEDGE** was developed as a Software Engineering Capstone.

| Member | Responsibility |
|--------|----------------|
| **Ehsen** | Backend & Authentication |
| **Anhad** | Frontend & Routing |
| **Naman** | Database & Schema |
| **Bhavya** | Gate Pass & Security |

---

## 🔮 Future Enhancements

Planned improvements include:

- Single-use QR passes with anti-replay protection
- Visitor pass management
- Expanded complaint management
- Hostel holiday management
- More detailed analytics dashboards
- Enhanced movement analytics
- Additional security controls

---

## 📜 License

This project is distributed under the **MIT License**.

---

## ⭐ CampusEDGE

> **Room allotment, gate security, and daily hostel life — unified in one full-stack platform.**
