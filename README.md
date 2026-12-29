# AI-Powered Cyber Fraud Investigation & Intelligence Platform

A modular, enterprise-grade forensic investigation platform designed for cybercrime analysts, financial fraud investigators, and law enforcement teams.

---

## 🏛️ System Architecture

The platform is structured into clean, decoupled tiers:

```
fraud-investigation-platform/
├── backend/
│   ├── app/
│   │   ├── api/             # REST endpoints (cases, evidence, entities, transactions, network, timeline, risk, AI assistant, reports)
│   │   ├── analytics/       # Correlation, explainable risk scoring engine, NetworkX graph engine
│   │   ├── db/              # SQLAlchemy models, SQLite/Postgres DB session
│   │   ├── models/          # Pydantic validation & response schemas
│   │   ├── services/        # Case lifecycle and evidence ingestion services
│   │   ├── config.py        # Environment & filesystem configurations
│   │   └── main.py          # FastAPI application entrypoint
│   └── requirements.txt     # Backend Python dependencies
│
├── frontend/
│   ├── src/
│   │   ├── components/      # Sidebar, Header, MetricCard, RiskBadge, StatusBadge, Shell
│   │   ├── pages/           # 11 Modular Pages (Dashboard, Investigations, Evidence, Entities, Transactions, Graph, Timeline, Risk, AI, Reports, Settings)
│   │   ├── services/        # Typed API service client
│   │   ├── types/           # Core domain TypeScript models
│   │   ├── App.tsx          # Client-side router
│   │   └── main.tsx         # DOM entrypoint
│   ├── package.json
│   ├── tailwind.config.js   # Dark cyber intelligence design system
│   └── vite.config.ts       # Proxy configuration to backend
│
└── data/                    # Ingested datasets
    ├── cdr.csv              # Call Data Records (Telecom)
    ├── transactions.csv     # Financial Transactions & UPI flows
    └── device_data.csv      # Forensic Hardware Mappings (Phone, IMEI, IMSI, MAC)
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Python 3.10+** (Tested on Python 3.14)
- **Node.js 18+** and **npm**

### 2. Backend Setup
```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
Backend API will be accessible at: `http://localhost:8000/api`
Interactive Swagger Docs at: `http://localhost:8000/docs`

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open your browser at: `http://localhost:5173`

---

## 🔍 Core Phase 1 Capabilities Delivered

1. **Professional Dark UI Shell**: Custom cybersecurity intelligence workstation with glassmorphism, responsive sidebar, telemetry header, and quick-action toolbars.
2. **Multi-Source Evidence Integration**: Preserved and loaded actual datasets (`cdr.csv`, `transactions.csv`, `device_data.csv`).
3. **Multi-Hop Money Flow Detection**: Real-time identification of layered intermediary mule accounts (`V001 → A001 → A002 → A003`).
4. **Hardware Correlation**: Detection of shared `IMEI001` and `MAC001` across multiple phone numbers and accounts.
5. **Explainable Risk Scoring**: Deterministic, transparent rules breaking down scores (e.g. Account `A002` scored 85/100 due to intermediary pass-through, velocity, and shared hardware).
6. **Grounded AI Investigation Assistant**: Ingests actual case facts and answers questions with direct forensic citations.
7. **Complete 11-Route Navigation Shell**: All core investigation pages wired and ready for Phase 2 feature expansion.
