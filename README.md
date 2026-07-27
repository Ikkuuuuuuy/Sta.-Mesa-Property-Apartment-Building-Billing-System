# 🏢 Sta.Mesa Property — Apartment Building & Billing System

A complete Property Management & Billing System for managing 15 rooms (Commercial & Residential), sub-meters (Water & Electricity), WiFi billing, role-based access (Owner, Management, Tenant), tenant KYC ID verification, and payment proof submissions.

![Sta.Mesa Property](https://img.shields.io/badge/Status-Active-brightgreen) ![License](https://img.shields.io/badge/License-MIT-blue)

---

## 🌟 Key Features

- 👑 **Multi-Role Authentication**:
  - **Owner**: Full administrative access, utility rate configuration, financial analytics, backup/restore.
  - **Management**: Room status management, meter reading entry, bill generation, payment approvals, KYC records inspection.
  - **Tenant**: Personal portal (`#/my-bills`) to view itemized room bills, monthly due date countdowns, upload payment receipts, and submit photo ID for KYC.
- ⚡ **Sub-Meter Variable Rate Calculator**: Dynamic water & electric rates per month with automated consumption & bill calculation.
- 🧾 **Separated Statements & Receipts**: Print individual receipts for **Rent**, **Water**, **Electric**, or **WiFi** separately, or print a combined statement.
- 💳 **Payment Proof Upload Queue**: Tenants upload GCash/Maya/Bank payment screenshots for 1-click confirmation by Management/Owner.
- 🪪 **Tenant Identity Verification (KYC)**: Store valid IDs (Passport, National ID, UMID, Driver's License) and emergency contact info locally.
- 💾 **100% Offline-First (IndexedDB)**: Complete browser-side data persistence with JSON export & import.

---

## 🛠️ Tech Stack

- **Frontend**: Vanilla HTML5, CSS3 (Dark Glassmorphism UI), JavaScript (ES6 Modules)
- **Database**: IndexedDB (Browser Native Database)
- **Routing**: Single Page Application (SPA) Hash Router
- **Deployment**: Vercel / GitHub Pages / Static Hosting

---

## 🚀 Local Setup & Running

```bash
# Clone repository
git clone https://github.com/Ikkuuuuuuy/Sta.-Mesa-Property-Apartment-Building-Billing-System.git
cd Sta.-Mesa-Property-Apartment-Building-Billing-System

# Serve locally
npx serve .
```

Open `http://localhost:3000` in your browser.

---

## 🔑 Quick Demo Credentials

- **Owner**: `owner` / `admin`
- **Management**: `manager` / `manager`
- **Tenant**: `tenant101` / `pass101` (or `tenant102` - `tenant305`)
