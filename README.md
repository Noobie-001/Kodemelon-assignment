# KodeMelon Lead Pipeline

This is a simple multi-tenant lead system for interview assessment use.

The project demonstrates:

1. tenant login with JWT
2. raw lead storage in MongoDB
3. structured lead storage in Supabase
4. plugin-based integrations with room for a future scraper

## Architecture

```text
React frontend
   |
Express backend
   |
   +--> MongoDB = raw lead payloads
   +--> Supabase = structured leads
   +--> Plugin registry = current + future integrations
```

## Main idea

When a lead comes into the system:

1. raw payload is saved in MongoDB
2. payload is normalized
3. structured lead is saved in Supabase

That is the only automation in this version of the system.

## Supported integrations

- website form
- Facebook lead ads
- property portal
- future scraper placeholder

## How to run

### Backend

```bash
cd /Users/piyushbhatt/Desktop/real-estate-crm-assessment/apps/backend
cp .env.example .env
npm install
npm run dev
```

### Frontend

```bash
cd /Users/piyushbhatt/Desktop/real-estate-crm-assessment/apps/frontend
cp .env.example .env
npm install
npm run dev
```

## Demo credentials

- Email: `admin@kodemelon.test`
- Password: `Password123!`
- Tenant slug: `kodemelon`

## Main files

- Backend app: [app.js](/Users/piyushbhatt/Desktop/real-estate-crm-assessment/apps/backend/src/app.js)
- Auth flow: [authRoutes.js](/Users/piyushbhatt/Desktop/real-estate-crm-assessment/apps/backend/src/routes/authRoutes.js)
- Storage layer: [repository.js](/Users/piyushbhatt/Desktop/real-estate-crm-assessment/apps/backend/src/lib/repository.js)
- Lead source mapping: [pluginRegistry.js](/Users/piyushbhatt/Desktop/real-estate-crm-assessment/apps/backend/src/lib/pluginRegistry.js)
- Lead ingestion flow: [leadIngestion.js](/Users/piyushbhatt/Desktop/real-estate-crm-assessment/apps/backend/src/lib/leadIngestion.js)
- Frontend dashboard: [App.jsx](/Users/piyushbhatt/Desktop/real-estate-crm-assessment/apps/frontend/src/App.jsx)

## Code structure

See [code-structure.md](/Users/piyushbhatt/Desktop/real-estate-crm-assessment/docs/code-structure.md) for the folder layout and a simple request flow explanation.

## Interview explanation

Use [interview-summary.md](/Users/piyushbhatt/Desktop/real-estate-crm-assessment/docs/interview-summary.md) for a short explanation in the interview.

## API and demo docs

- API details: [api.md](/Users/piyushbhatt/Desktop/real-estate-crm-assessment/docs/api.md)
- Demo script: [demo-script.md](/Users/piyushbhatt/Desktop/real-estate-crm-assessment/docs/demo-script.md)
