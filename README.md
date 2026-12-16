# FuelGuard Full-Stack SaaS

FuelGuard is a React/Vite frontend with an Express API. Operational data is held in an in-memory demo store by default; PostgreSQL schemas are provided as starting points.

## Run locally

Start the backend in one terminal:

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The frontend runs at `http://localhost:5173` and the backend at `http://localhost:5000`. The backend health endpoint is `/api/health`.

## Added station and fleet modules

- Station owner first-login steps and a station operations gate.
- eTIMS/VSCU onboarding settings, tank/probe setup, and pump/nozzle mappings.
- Live forecourt telemetry and simulated pause, resume, stop, completion, and M-Pesa callback workflows.
- Searchable and filterable incoming e-LPO queue with status/grade filters, PDF preview, and pump authorization.
- Bank statement CSV and basic MT940 text import, candidate matching, and human confirmation.
- Fleet vehicle limits and one-click e-LPO creation.
- Client statement payment drawer for bank transfer, cash, or M-Pesa.

The v2 prototype routes are mounted under `/api/v2`; their state is separate from the legacy API only where needed and otherwise updates the shared in-memory tanks, vehicles, LPOs, fuel entries, statements, and balances.

## Prototype limitations

The station auth and authenticator flow is a UI/API demonstration: it does not store or validate real passwords, provision TOTP, or provide production authentication. Any six-digit code passes the demo check. Forecourt actions, M-Pesa callbacks, and eTIMS statuses are simulated; no physical pump, KRA, or Safaricom integration is connected. CSV and basic MT940 statement data can be imported. PDF/OCR extraction is not implemented. Do not use this prototype to authorize real fuel dispensing or post real transactions.

The backend uses in-memory state, which resets when it restarts. `backend/db/schema.sql` and `backend/db/schema-v2.sql` are reference schemas and are not automatically migrated or used by the current API.
