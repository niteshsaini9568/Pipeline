# Pipeline AI — Integrations Technical Assessment

This repository implements a **full-stack integrations demo**: a **React** frontend and **FastAPI** backend that connect to third-party providers via **OAuth 2.0**, persist short-lived OAuth state and tokens in **Redis**, and **load normalized “integration items”** from provider APIs.

The assessment focus is **HubSpot** (OAuth + CRM data). **Airtable** and **Notion** modules exist as reference patterns; their app credentials may be redacted in the starter project.

---

## Table of contents

1. [High-level architecture](#high-level-architecture)
2. [End-to-end flows (with diagrams)](#end-to-end-flows-with-diagrams)
3. [Technology stack](#technology-stack)
4. [Project structure](#project-structure)
5. [Prerequisites](#prerequisites)
6. [Local setup](#local-setup)
7. [Configuration](#configuration)
8. [Backend API reference](#backend-api-reference)
9. [HubSpot-specific notes](#hubspot-specific-notes)
10. [Data model: `IntegrationItem`](#data-model-integrationitem)
11. [Troubleshooting](#troubleshooting)

---

## High-level architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (localhost:3000)"]
        UI["React UI\n(MUI + axios)"]
    end

    subgraph Backend["Backend (localhost:8000)"]
        API["FastAPI\nmain.py"]
        INT["integrations/*.py"]
        REDIS_MOD["redis_client.py"]
    end

    subgraph Data["Data & external"]
        REDIS[("Redis\nstate + tokens")]
        HS["HubSpot OAuth\n& CRM API"]
    end

    UI -->|HTTP JSON / FormData| API
    API --> INT
    INT --> REDIS_MOD
    REDIS_MOD --> REDIS
    INT -->|OAuth + REST| HS
```

**Roles**

| Layer | Responsibility |
|--------|----------------|
| **Frontend** | Collect `user_id` / `org_id`, open OAuth popup, poll until close, fetch credentials, call `/load` with credentials JSON. |
| **FastAPI** | Expose `/integrations/{provider}/authorize`, `oauth2callback`, `credentials`, `load`. |
| **Redis** | Store OAuth `state` (CSRF) and temporary credentials keyed by `org_id:user_id`. |
| **Provider (HubSpot)** | Authorization server + CRM APIs used after token is issued. |

---

## End-to-end flows (with diagrams)

### 1) System context — what runs where

```mermaid
flowchart TB
    subgraph Client
        A[User selects integration]
        B[Connect → popup]
        C[Load data]
    end

    subgraph Server["FastAPI"]
        D[Authorize: save state → return URL]
        E[Callback: validate state → exchange code → save tokens]
        F[Credentials: read+delete Redis → return JSON]
        G[Load: call HubSpot CRM → return IntegrationItems]
    end

    subgraph Stores
        R[Redis]
    end

    subgraph External
        H[HubSpot]
    end

    A --> D
    B --> H
    H --> E
    E --> R
    C --> F
    F --> R
    C --> G
    G --> H
    D --> R
```

### 2) OAuth sequence (HubSpot example)

This matches the pattern used in the UI (`hubspot.js`) and backend (`hubspot.py`).

```mermaid
sequenceDiagram
    participant U as User / Browser
    participant FE as React frontend
    participant BE as FastAPI backend
    participant R as Redis
    participant HS as HubSpot

    U->>FE: Click "Connect to HubSpot"
    FE->>BE: POST /integrations/hubspot/authorize<br/>Form: user_id, org_id
    BE->>R: SET hubspot_state:{org}:{user} (TTL)
    BE-->>FE: OAuth authorize URL (string)
    FE->>HS: window.open(authorize URL)
    HS->>U: Login + consent
    HS->>BE: GET /integrations/hubspot/oauth2callback?code&state
    BE->>R: GET + validate state, DELETE state key
    BE->>HS: POST /oauth/v1/token (code exchange)
    HS-->>BE: access_token (+ refresh, etc.)
    BE->>R: SET hubspot_credentials:{org}:{user} (TTL)
    BE-->>FE: HTML page that closes popup
    FE->>BE: POST /integrations/hubspot/credentials<br/>Form: user_id, org_id
    BE->>R: GET + DELETE credentials key
    BE-->>FE: credentials JSON
    FE->>FE: Show "Connected" + show Data section
```

**Important details**

- **State** is stored in Redis as JSON and also sent to HubSpot as **URL-safe Base64** so query-string encoding does not break `json.loads` on callback.
- **Credentials** are **one-time fetch**: backend deletes them from Redis after `/credentials` succeeds (same idea as other integrations).

### 3) Load data flow (after connect)

```mermaid
sequenceDiagram
    participant U as User
    participant FE as React frontend
    participant BE as FastAPI
    participant HS as HubSpot CRM API

    U->>FE: Click "Load data"
    FE->>BE: POST /integrations/hubspot/load<br/>Form: credentials (JSON string)
    BE->>BE: Parse credentials → access_token
    loop contacts, companies, deals
        BE->>HS: GET /crm/v3/objects/...
        HS-->>BE: results[]
    end
    BE->>BE: Map each record → IntegrationItem
    BE-->>FE: JSON array of items
    FE->>FE: Render JSON in UI + console.log
```

Backend also **prints** the list to the server console (as suggested in the assessment instructions).

---

## Technology stack

| Area | Technology |
|------|------------|
| Frontend | JavaScript, React, Material UI (MUI), axios |
| Backend | Python 3.11+, FastAPI, uvicorn |
| HTTP clients | `httpx` (async token exchange), `requests` (CRM GETs) |
| Cache / session | Redis (async client via `redis.asyncio`) |
| Env files | `python-dotenv` loads `backend/.env` and `backend/integrations/.env` |

---

## Project structure

```
Pipeline AI Assignment/
├── backend/
│   ├── main.py                 # FastAPI app + routes + CORS
│   ├── redis_client.py         # Redis connection + helpers (loads .env)
│   ├── requirements.txt
│   └── integrations/
│       ├── integration_item.py # Shared IntegrationItem model
│       ├── hubspot.py          # HubSpot OAuth + get_items_hubspot
│       ├── airtable.py         # Reference integration
│       ├── notion.py           # Reference integration
│       └── .env                # Optional: redis_*, local secrets (gitignore recommended)
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.js              # Theme + page shell
│   │   ├── theme.js            # MUI theme
│   │   ├── integration-form.js # User/org + provider picker + DataForm
│   │   ├── data-form.js        # Load / clear + JSON preview
│   │   └── integrations/
│   │       ├── hubspot.js
│   │       ├── airtable.js
│   │       └── notion.js
│   └── package.json
├── Integrations Technical Assessment Instructions.pdf
└── README.md                   # This file
```

---

## Prerequisites

- **Node.js** (for `npm`)
- **Python 3.10+** (3.11 recommended)
- **Redis** reachable at the host/port you configure (local, Docker, or cloud)
- **HubSpot developer app** with OAuth enabled (for real HubSpot testing)

---

## Local setup

### 1) Redis

Start Redis on the host/port you put in `.env` (default `localhost:6379`).  
Example with Docker:

```bash
docker run -d --name redis-dev -p 6379:6379 redis:7-alpine
```

If your Redis requires a password, set `redis_pass` in `.env` (see [Configuration](#configuration)).

### 2) Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

Run API server (from `backend`):

```bash
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Health check: open `http://127.0.0.1:8000/` → `{"Ping":"Pong"}`.

### 3) Frontend

```bash
cd frontend
npm install
npm run start
```

App URL: `http://localhost:3000` (proxies/dev server; API calls go to `http://localhost:8000`).

---

## Configuration

### Redis (`backend/redis_client.py`)

Environment variables (loaded from `backend/.env` then `backend/integrations/.env`):

| Variable | Purpose | Default |
|----------|---------|---------|
| `redis_host` | Redis host | `localhost` |
| `redis_port` | Redis port | `6379` |
| `redis_pass` | Password if ACL/auth enabled | unset |

Example `backend/integrations/.env`:

```env
redis_host=127.0.0.1
redis_port=6379
redis_pass=your_password_if_any
```

### HubSpot (`backend/integrations/hubspot.py`)

For the assessment you configure:

- **Client ID** / **Client secret** in your HubSpot private app
- **Redirect URI** (must match exactly):

  `http://localhost:8000/integrations/hubspot/oauth2callback`

- **Scopes** in the HubSpot app must match what the backend requests (e.g. CRM read scopes for contacts, companies, deals). A mismatch produces HubSpot’s “scopes in install URL vs app” error.

**Security:** Prefer moving `CLIENT_ID` / `CLIENT_SECRET` into environment variables and reading them in code rather than committing secrets.

---

## Backend API reference

All integration routes follow the same shape:

| Step | Method | Path | Body (form) | Returns |
|------|--------|------|-------------|---------|
| Start OAuth | `POST` | `/integrations/{provider}/authorize` | `user_id`, `org_id` | Authorize URL string |
| OAuth callback | `GET` | `/integrations/{provider}/oauth2callback` | query: `code`, `state` | HTML (closes popup) |
| Fetch tokens | `POST` | `/integrations/{provider}/credentials` | `user_id`, `org_id` | Credentials JSON |
| Load items | `POST` | `/integrations/{provider}/load` | `credentials` (JSON string) | List of `IntegrationItem` (JSON) |

`{provider}` ∈ `hubspot`, `airtable`, `notion`.

**CORS** is allowed for `http://localhost:3000` in `main.py`.

---

## HubSpot-specific notes

1. **Authorize URL** — Built with `client_id`, `redirect_uri`, `scope`, and Base64-url `state`.
2. **Token URL** — `POST https://api.hubapi.com/oauth/v1/token` with `application/x-www-form-urlencoded` body.
3. **CRM reads** — `get_items_hubspot` calls:
   - `GET /crm/v3/objects/contacts`
   - `GET /crm/v3/objects/companies`
   - `GET /crm/v3/objects/deals`  
   Non-200 responses for a given object type are skipped so other types can still return data.

---

## Data model: `IntegrationItem`

Defined in `backend/integrations/integration_item.py`. HubSpot mapping (simplified) uses:

- `id` — CRM record id  
- `type` — `contact` | `company` | `deal`  
- `name` — From common property fields (`firstname`, `name`, `dealname`, …)  
- `creation_time` / `last_modified_time` — From HubSpot payload when present  
- `url` — Link to HubSpot UI (simplified in code)

FastAPI returns these objects as JSON arrays to the frontend.

---

## Troubleshooting

| Symptom | Likely cause | What to do |
|---------|----------------|------------|
| `500` on `/authorize`, Redis errors | Redis not running or wrong host/port/password | Start Redis; verify `.env`; restart uvicorn |
| HubSpot “scope mismatch” | App scopes ≠ URL scopes | Align scopes in HubSpot app with `HUBSPOT_SCOPES` in `hubspot.py` |
| `500` on callback, JSON error on `state` | Old code / plain JSON in `state` | Use current Base64 state encoding; restart backend |
| `400` “No credentials found” | Popup closed before finish, or TTL expired | Re-run connect; ensure callback completes |
| Frontend can’t call API | CORS or wrong API URL | Backend must allow `localhost:3000`; axios base is `http://localhost:8000` |
| `ModuleNotFoundError: kombu` | Missing dependency | `pip install -r requirements.txt` (includes `kombu`) |

---

## Quick verification checklist

1. `GET http://127.0.0.1:8000/` → `Ping` / `Pong`  
2. Redis up; `redis_client` can connect (no auth errors in logs)  
3. HubSpot app redirect URI + scopes configured  
4. UI: select HubSpot → Connect → popup completes → Connected  
5. Load data → JSON appears in UI and items logged in backend terminal  

---

*This README describes the implementation as wired for the Pipeline AI integrations assessment. Adjust URLs, secrets, and scopes for staging/production deployments.*
