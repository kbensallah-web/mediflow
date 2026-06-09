# MediFlow ER Clinical Management System

A production-ready React frontend for emergency department triage, staff authentication, and admin resource monitoring. Built from the Stitch design references in `stitch_mediflow_ai_triage_system/`.

## Tech Stack

- **React 19** + **Vite 6**
- **Tailwind CSS 4** with Clinical Precision design tokens
- **shadcn/ui** primitives (Button, Input, Select, DropdownMenu)
- **Lucide React** icons
- **React Router 7** for navigation

## Features

- **ER Waiting Queue** — Live patient cards sorted by severity then wait time
- **Staff Authentication** — Validated login form with loading/success states
- **Admin Dashboard** — Metrics, alerts, charts, AI recommendations
- **Patient Intake** — Manual triage entry into the queue
- **Real-time Simulation** — Patients arriving, wait times ticking, priority changes, alerts

### Queue Actions

| Action | Behavior |
|--------|----------|
| Assign MD | Assigns a random on-shift doctor with loading state |
| Override Priority | Escalates severity (L4→L3→L2→L1) |
| Discharge | Removes patient from queue |

## Getting Started

```bash
cd mediflow-app
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Demo Login Credentials

Use any valid form data. Example:

| Field | Value |
|-------|-------|
| Full Name | Dr. Jane Smith |
| Staff ID | MF-1234-2024 |
| Department | Emergency Department (ER) |
| Email | jane.smith@mediflow.com |
| Password | password123 |

Staff ID must match pattern `MF-XXXX-2024`.

## Project Structure

```
src/
├── components/
│   ├── PatientCard.tsx      # Individual queue patient card
│   ├── QueueList.tsx        # Grid of patients + empty state
│   ├── AuthForm.tsx         # Staff login with validation
│   ├── MetricCard.tsx       # Dashboard stat cards
│   ├── AlertPanel.tsx       # Resource alert list
│   ├── layout/              # Header, BottomNav, AppShell
│   └── ui/                    # shadcn primitives
├── context/
│   └── MedFlowContext.tsx   # Global state (patients, alerts, session)
├── hooks/
│   └── useSimulation.ts     # Real-time interval simulation
├── data/
│   └── mockData.ts          # Initial patients, alerts, metrics
├── lib/
│   ├── queue.ts             # Sort/filter/priority logic
│   └── utils.ts             # cn(), formatWaitTime()
├── pages/
│   ├── AuthPage.tsx
│   ├── QueuePage.tsx
│   ├── AdminPage.tsx
│   ├── DashboardPage.tsx
│   └── IntakePage.tsx
└── types/
    └── index.ts
```

## Build

```bash
npm run build
npm run preview
```
