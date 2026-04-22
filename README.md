# ODM CRM

A local CRM application with AI-powered features, built with a modern TypeScript stack.

## Tech Stack

- **Shared**: TypeScript types, Zod schemas, constants
- **Server**: Hono + SQLite (libsql) + Drizzle ORM + Anthropic SDK
- **Client**: React + Vite + Tailwind CSS v4

## Prerequisites

- **Node.js** >= 20 (tested on v25, Apple Silicon)
- **Anthropic API key** — [get one here](https://console.anthropic.com/)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example env file and add your Anthropic API key:

```bash
cp .env.example .env
```

Edit `.env`:

```
ANTHROPIC_API_KEY=sk-ant-...    # Your Anthropic API key (required)
DATABASE_PATH=./data/crm.db     # SQLite database path (optional)
PORT=3001                       # Server port (optional)
```

> The `ANTHROPIC_API_KEY` is required for AI features (contact summaries, deal analysis, smart import). The app will still run without it, but any AI-powered endpoints will fail.

### 3. Initialize the database

```bash
npm run db:push
```

This creates the SQLite database at `data/crm.db` and sets up all tables.

### 4. Start development

```bash
npm run dev
```

This runs shared build, then starts the server and client concurrently:
- Server: http://localhost:3001
- Client: http://localhost:5173

The client proxies `/api` requests to the server automatically via Vite.

## Project Structure

```
odm-crm/
├── shared/          # Shared types, schemas, constants
│   └── src/
│       ├── types/   # TypeScript interfaces (Contact, Deal, etc.)
│       ├── schemas/ # Zod validation schemas
│       └── constants/ # Enums (deal stages, interaction types)
├── server/          # Hono API server
│   └── src/
│       ├── db/      # Drizzle schema, connection
│       ├── routes/  # API route handlers
│       └── services/ # Business logic
├── client/          # React SPA
│   └── src/
│       ├── components/ # UI components
│       ├── pages/    # Page components
│       └── lib/      # API client, utilities
└── data/            # SQLite database (gitignored)
    └── crm.db
```

## NPM Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start server + client with hot reload |
| `npm run build` | Build all workspaces for production |
| `npm run db:push` | Push schema changes to the database |
| `npm run db:studio` | Open Drizzle Studio (DB browser) |
| `npm run db:seed` | Insert demo data (skipped if organizations already exist) |

## Features

### Core CRM
- **Contacts** — create, edit, search, tag, track status (lead/prospect/customer)
- **Organizations** — company profiles with industry, size, revenue
- **Deals** — pipeline with stages (prospecting through closed won/lost)
- **Interactions** — log emails, calls, meetings, notes
- **Activities** — audit trail of all changes
- **Dashboard** — metrics, pipeline overview, recent activity

### AI Features
- **Contact summaries** — AI-generated insights from interaction history
- **Deal analysis** — win probability, risks, and suggestions
- **Next actions** — prioritized recommendations across the pipeline
- **Interaction insights** — sentiment, action items, key topics

### Smart Import
Import CRM data from multiple sources using AI extraction:

| Input Method | Supported Formats |
|---|---|
| File upload | `.xlsx`, `.xls`, `.csv`, `.docx`, `.pdf`, `.png`, `.jpg`, `.txt` |
| URL | Any public webpage |
| Text paste | Freeform text (emails, notes, business cards) |

**Workflow:**
1. Provide data via file, URL, or pasted text
2. Claude AI extracts contacts, organizations, deals, and interactions
3. Review and edit the extracted data in the UI
4. Click "Enrich" on organizations to auto-fill details from web search
5. Confirm to save everything to the database

## API Endpoints

All endpoints are prefixed with `/api`.

| Method | Path | Description |
|---|---|---|
| | **Contacts** | |
| GET | `/contacts` | List (paginated, searchable, filterable) |
| GET | `/contacts/:id` | Get with tags and stats |
| POST | `/contacts` | Create |
| PATCH | `/contacts/:id` | Update |
| DELETE | `/contacts/:id` | Delete |
| POST | `/contacts/:id/tags` | Add tags |
| DELETE | `/contacts/:id/tags/:tagId` | Remove tag |
| | **Organizations** | |
| GET | `/organizations` | List |
| GET | `/organizations/:id` | Get with contact/deal counts |
| POST | `/organizations` | Create |
| PATCH | `/organizations/:id` | Update |
| DELETE | `/organizations/:id` | Delete |
| | **Deals** | |
| GET | `/deals` | List |
| GET | `/deals/pipeline` | Pipeline view |
| GET | `/deals/:id` | Get with details |
| POST | `/deals` | Create |
| PATCH | `/deals/:id` | Update |
| PATCH | `/deals/:id/stage` | Change stage |
| DELETE | `/deals/:id` | Delete |
| POST | `/deals/:id/tags` | Add tags |
| DELETE | `/deals/:id/tags/:tagId` | Remove tag |
| | **Interactions** | |
| GET | `/interactions` | List |
| GET | `/interactions/:id` | Get |
| POST | `/interactions` | Create |
| PATCH | `/interactions/:id` | Update |
| DELETE | `/interactions/:id` | Delete |
| | **Tags** | |
| GET | `/tags` | List tags |
| POST | `/tags` | Create tag |
| PATCH | `/tags/:id` | Update tag |
| DELETE | `/tags/:id` | Delete tag |
| | **Settings** | |
| GET | `/settings` | Current settings (masked API key) |
| POST | `/settings/api-key` | Update Anthropic API key (persists to `.env`) |
| POST | `/settings/test-api-key` | Verify the configured API key |
| | **Smart Import** | |
| POST | `/ingest/upload` | Upload file (multipart) |
| POST | `/ingest/url` | Analyze URL |
| POST | `/ingest/text` | Analyze pasted text |
| POST | `/ingest/confirm` | Save confirmed data |
| POST | `/ingest/enrich-organization` | Enrich org from web search |
| | **AI** | |
| POST | `/ai/contact-summary` | Summarize contact |
| POST | `/ai/deal-analysis` | Analyze deal |
| POST | `/ai/next-actions` | Suggest next actions |
| POST | `/ai/interaction-insights` | Analyze interaction |
| | **Other** | |
| GET | `/dashboard/metrics` | Dashboard stats |
| GET | `/dashboard/pipeline` | Pipeline data |
| GET | `/dashboard/recent-activities` | Recent activity feed |
| GET | `/search?q=` | Global search |
| GET | `/activities` | Activity log |
| GET | `/health` | Health check |

## Troubleshooting

**Port already in use** — Kill existing processes:
```bash
lsof -ti:3001 -ti:5173 | xargs kill -9
```

**Database issues** — Reset the database:
```bash
rm data/crm.db
npm run db:push
```

**Shared package errors** — Rebuild shared:
```bash
npm run build --workspace=shared
```

**Type errors on `npm run dev`** — The server may show `rootDir` TS errors from the shared package source. These are harmless — the app runs from compiled `shared/dist/` and works correctly.
