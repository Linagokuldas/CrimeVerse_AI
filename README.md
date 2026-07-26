# 🔍 CrimeVerse AI — Police Intelligence & Case Management Platform

> An AI-powered Crime Intelligence Platform enabling police to query crime databases through a multilingual chatbot and uncover hidden connections among crimes, offenders, victims, locations, and financial activities.

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%2018-61DAFB?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Bundler-Vite-646CFF?logo=vite)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Styling-TailwindCSS-38B2AC?logo=tailwindcss)](https://tailwindcss.com/)
[![SQLAlchemy](https://img.shields.io/badge/ORM-SQLAlchemy-CC0000)](https://www.sqlalchemy.org/)

---

## 🎯 Project Goal

CrimeVerse AI combines:

- 🗂️ **Crime Analytics** — Real-time dashboards with hotspot maps, trend charts, and KPI tiles
- 🔗 **Criminal Network Analysis** — Force-directed graph showing relationships between suspects, victims, witnesses, and officers
- 🧠 **Offender Profiling** — AI-generated risk scores and behavioral insights for each person of interest
- 📍 **Hotspot Forecasting** — Predictive heat-maps of potential crime zones based on historical patterns
- 💬 **Multilingual AI Chatbot** — Natural language query interface (powered by Gemini) supporting multiple Indian regional languages
- 📋 **Case & FIR Management** — Full lifecycle management of FIRs, cases, evidence, and custody chains
- 💰 **Financial Intelligence** — Track suspicious transactions, flag high-risk accounts
- 🔔 **Alert System** — Real-time alert notifications with severity levels

---

## 🏗️ Architecture

```
CrimeVerseAI/
├── backend/                # FastAPI REST API
│   ├── main.py             # API routes (save/load all entity types)
│   ├── models.py           # SQLAlchemy ORM models
│   ├── schemas.py          # Pydantic response schemas
│   ├── database.py         # SQLite database session
│   └── requirements.txt    # Python dependencies
│
├── frontend/               # React 18 + Vite SPA
│   ├── src/
│   │   ├── main.jsx        # Entry point
│   │   └── index.css       # Tailwind base styles
│   ├── app/
│   │   └── crime.jsx       # Main application (all modules)
│   ├── index.html          # Vite HTML shell
│   ├── vite.config.js      # Vite configuration
│   └── tailwind.config.js  # Tailwind configuration
│
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- **npm 9+**

---

### 1. Clone the Repository

```bash
git clone https://github.com/deepikadevaraj421/CrimeVerseAI.git
cd CrimeVerseAI
```

---

### 2. Start the Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --port 8000
```

The API will be available at: **http://localhost:8000**  
Interactive API docs: **http://localhost:8000/docs**

---

### 3. Start the Frontend (Vite + React)

```bash
cd frontend
npm install
npx vite --port 3000
```

Open your browser at: **http://localhost:3000**

---

## ✨ Key Features

| Module | Description |
|---|---|
| **📤 Upload Dataset** | Import real FIRs, persons, cases, financials & relationships from CSV / Excel / JSON |
| **Dashboard** | KPI tiles, crime trend charts, live alert feed |
| **FIR Management** | File, view, update & link FIRs to cases |
| **Case Management** | Assign suspects/victims/witnesses, evidence tracking |
| **Evidence Vault** | Upload digital evidence with custody chain logs |
| **Criminal Network** | Interactive graph visualization of relationships |
| **Financial Intel** | Flag suspicious transactions & risk-rated accounts |
| **AI Chatbot** | Gemini-powered multilingual query assistant |
| **Predictive Map** | Crime hotspot heat-map & forecasting |
| **Reports** | Exportable PDF/CSV analytics reports |
| **Admin Panel** | User management, role-based access control |

---

## 📤 Upload Your Own Dataset

Instead of relying on sample data, you can import your own real records directly into the platform.

### Supported Formats
| Format | Extension |
|---|---|
| CSV (comma-separated) | `.csv` |
| Excel Spreadsheet | `.xlsx`, `.xls` |
| JSON Array | `.json` |

### How to Use
1. Go to **Settings → Upload Your Own Dataset** (or click **Upload Dataset** from the empty Dashboard)
2. Select the **entity type** to import (FIRs, Persons, Cases, Financial Records, or Relationships)
3. Click **Download Template** to get the exact column format for that entity type
4. Fill in your data and **drag-and-drop** or browse to upload your file
5. Preview the first 5 rows, then click **Import**

### CSV Column Reference

| Entity | Required Columns | Optional Columns |
|---|---|---|
| **FIRs** | `filed_date, station, category, district, narrative` | `id, complainant_id, status, officer_id` |
| **Persons** | `full_name` | `id, national_id, phone, address, dob, roles, notes` |
| **Cases** | `title, status, priority` | `id, linked_fir_ids, suspect_ids, victim_ids, witness_ids` |
| **Financial** | `person_id, amount, risk, date` | `id, account_number, reason` |
| **Relationships** | `a, b, type` | `id, note` |

> **Tip:** For list columns (e.g. `suspect_ids`), use semicolons to separate multiple IDs: `P-001;P-002`



---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, TailwindCSS, Lucide Icons, Recharts |
| **Backend** | FastAPI, SQLAlchemy, SQLite, Uvicorn |
| **AI / NLP** | Google Gemini API (multilingual chatbot) |
| **Visualization** | Recharts, force-graph (D3-based) |
| **Auth** | bcrypt password hashing, role-based access |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/all` | Fetch all data (persons, firs, cases, etc.) |
| `POST` | `/api/save/{field}` | Persist field data (any entity type) |

---

## 🔐 Default Credentials (Sample Data)

After clicking **"Load Sample Dataset"** on the login page:

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Officer | `officer1` | `pass1234` |

---

## 📸 Screenshots

> Login → Dashboard → Criminal Network → AI Chatbot

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first.

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

*Built with ❤️ for DATATHON 2026*
