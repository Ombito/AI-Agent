# AgentFlow Python backend

This backend uses **Python + FastAPI + SQLAlchemy + PostgreSQL**. It is designed to replace the React frontend's demo/localStorage data with persistent API data.

## 1. Install the tools

Install:
- Python 3.11 or newer (3.12 recommended)
- PostgreSQL 15 or newer
- pgAdmin (optional, useful for managing PostgreSQL)
- VS Code (optional)

Check Python:
```bash
python --version
```

Check PostgreSQL is running. During installation, note the database username and password. The common local username is `postgres`.

## 2. Create the database

Open pgAdmin:
1. Connect to your local PostgreSQL server.
2. Right-click **Databases** → **Create** → **Database**.
3. Enter `agentflow` as the database name.
4. Save.

Or use the SQL tool:
```sql
CREATE DATABASE agentflow;
```

## 3. Open this project in VS Code

Extract the ZIP file, open the `agentflow-python-backend` folder in VS Code, then open its integrated terminal.

Create a virtual environment:

### Windows PowerShell
```powershell
py -3 -m venv .venv
.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, run this once for the current terminal:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv\Scripts\Activate.ps1
```

### macOS / Linux
```bash
python3 -m venv .venv
source .venv/bin/activate
```

## 4. Install Python dependencies

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## 5. Configure environment variables

Copy `.env.example` to `.env`.

### Windows PowerShell
```powershell
Copy-Item .env.example .env
```

### macOS / Linux
```bash
cp .env.example .env
```

Open `.env` and replace the database password and JWT secret:

```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/agentflow
JWT_SECRET=use-a-long-random-secret-with-at-least-32-characters
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
CLIENT_ORIGIN=http://localhost:5173
```

Use your actual PostgreSQL username/password. If the password contains special URL characters such as `@`, `:`, `/` or `#`, URL-encode them before putting them in the URL. Never commit `.env` to Git.

## 6. Start the backend

From the project root, with the virtual environment activated:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

You should see that Uvicorn is running.

Check:
- Health: http://127.0.0.1:8000/health
- Interactive API docs: http://127.0.0.1:8000/docs
- Alternative docs: http://127.0.0.1:8000/redoc

On first startup, this starter creates the tables automatically. For a production deployment, introduce Alembic migrations rather than relying on `create_all`.

## 7. Test the API in Swagger

1. Open http://127.0.0.1:8000/docs.
2. Expand `POST /api/v1/auth/register`.
3. Click **Try it out** and submit:
```json
{
  "name": "AgentFlow Admin",
  "email": "admin@example.com",
  "password": "StrongPassword123!"
}
```
4. Copy the returned `token`.
5. Click **Authorize** near the top of Swagger.
6. Paste the token (the dialog expects the bearer token; Swagger adds the Bearer scheme).
7. Try `POST /api/v1/bots`:
```json
{
  "name": "Customer Support Assistant",
  "description": "Answers customer questions",
  "instructions": "Be helpful, accurate and concise.",
  "language": "English",
  "status": "Draft",
  "welcome": "Hello! How can I help you today?"
}
```
8. Try `GET /api/v1/bots` to confirm the record was saved.

## 8. Endpoints

All endpoints below use the `/api/v1` prefix. Except registration and login, they require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/auth/register` | Create user account |
| POST | `/auth/login` | Log in |
| GET | `/auth/me` | Current user |
| GET, POST | `/bots` | List/create bots |
| GET, PATCH, DELETE | `/bots/{bot_id}` | Read/update/delete bot |
| GET, POST | `/knowledge` | List/create knowledge sources |
| PATCH, DELETE | `/knowledge/{source_id}` | Update/delete knowledge source |
| GET | `/conversations` | List conversations; optional `?status=Open&channel=WHATSAPP` |
| GET | `/conversations/{conversation_id}` | Conversation and messages |
| PATCH | `/conversations/{conversation_id}` | Change status |
| POST | `/conversations/{conversation_id}/messages` | Add a message |
| GET | `/channels` | List channel connection records |
| PATCH | `/channels/{provider}` | Create/update channel metadata |
| DELETE | `/channels/{provider}` | Disconnect a channel |
| GET | `/billing` | Current subscription |
| PATCH | `/billing/plan` | Save selected plan |
| GET | `/analytics/overview` | Dashboard summary |

Channel provider values: `WEB_CHAT`, `WHATSAPP`, `TELEGRAM`, `DISCORD`.

### Example request bodies

Register:
```json
{"name":"Admin","email":"admin@example.com","password":"StrongPassword123!"}
```

Create bot:
```json
{"name":"Sales Assistant","description":"Helps with sales enquiries","instructions":"Answer clearly","language":"English","status":"Draft","welcome":"How can I help?"}
```

Add knowledge:
```json
{"title":"Returns policy","content":"Customers can request a return within 14 days..."}
```

Change conversation status:
```json
{"status":"Resolved"}
```

Add a message:
```json
{"role":"AGENT","content":"Thanks for contacting support. How can I help?"}
```

Save channel display metadata:
```json
{"connected":false,"display_name":"AgentFlow Discord server","external_account_id":"provider-account-id"}
```

Choose plan:
```json
{"plan":"Pro"}
```

**Channel warning:** saving channel metadata is not the same as connecting a live channel. Do not set `connected` to true until OAuth/bot-token verification and webhook setup are implemented. Never send provider secrets from the browser. Store provider tokens encrypted on the server.

**Billing warning:** the plan endpoint only saves a preview selection. It does not charge customers. A payment provider and verified payment webhooks must be integrated before charging.

## 9. Connect the React frontend

In the React app, set:
```ts
const API_BASE_URL = "http://127.0.0.1:8000/api/v1";
```

Example API helper:
```ts
export async function apiRequest(path: string, token?: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "API request failed");
  }

  if (response.status === 204) return null;
  return response.json();
}
```

Example:
```ts
const result = await apiRequest("/bots", token);
console.log(result);
```

Replace the existing `useDemoData()` / `localStorage` data functions with API calls. Use the real UUID IDs returned by the API; existing sample conversation IDs such as `AF-1048` are not database IDs.

For production, prefer secure HttpOnly, Secure, SameSite cookies or a carefully designed short-lived access-token/refresh-token flow instead of storing long-lived JWTs in browser localStorage.

## 10. Before production

This is a development starter, not a complete production deployment. Before public launch:
- Add Alembic database migrations.
- Add email verification, password reset, refresh-token rotation, logout/session revocation.
- Add request rate limits and stricter CORS/HTTPS configuration.
- Add pagination and filtering for large conversation histories.
- Add encrypted provider credential storage and verified WhatsApp, Telegram and Discord webhooks.
- Add an AI provider/service for generating bot responses; message persistence alone does not implement AI.
- Add payment checkout and signed billing webhooks.
- Add automated tests, monitoring, database backups and deployment secrets.
