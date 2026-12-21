# RobotBox

React + TypeScript frontend and FastAPI + PostgreSQL backend.

## What's connected in this update

- Registration and login use the FastAPI authentication endpoints and JWT bearer tokens.
- The frontend loads the signed-in user's profile, bots, knowledge sources, conversations, channel metadata, subscription and overview counts from the backend.
- Chatbot create, update and delete operations persist through `/api/v1/bots`.
- Knowledge source create, update and delete operations persist through `/api/v1/knowledge`.
- Conversation lists and message histories are read from PostgreSQL through `/api/v1/conversations`.
- Subscription plan selection persists through `/api/v1/billing/plan`.
- Channel pages store only non-secret setup references. They are **not live WhatsApp or Telegram connections yet**.

## Backend setup (Windows PowerShell)

Open a terminal in `backend`:

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env` with your PostgreSQL connection string and a JWT secret of at least 32 characters. Keep `.env` private and never upload it or commit it.

Example:

```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/agentflow
JWT_SECRET=replace-with-a-long-random-secret-at-least-32-characters
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
CLIENT_ORIGIN=http://localhost:5173
```

Create the PostgreSQL database named `agentflow` in pgAdmin if it does not already exist.

Start the API:

```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify `http://127.0.0.1:8000/health` and open `http://127.0.0.1:8000/docs`.

## Frontend setup (second terminal)

Open a terminal in `frontend`:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

The frontend `.env` contains:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Open the Vite URL (normally `http://localhost:5173`), create an account, and sign in.

## Important current limitations

1. WhatsApp Cloud API and Telegram Bot API credentials, webhook verification, inbound message processing and outbound replies are not implemented in this update. The channel screens deliberately do not collect or store provider secrets.
2. The chatbot preview does not yet call an LLM. Bot instructions and knowledge are stored, but an AI response provider and retrieval pipeline still need to be connected.
3. Analytics currently uses available aggregate records. Daily time-series and response-time metrics are not yet tracked.
4. Billing plan selection is stored, but payment checkout and subscription webhooks are not implemented.
5. The backend currently creates tables with SQLAlchemy `create_all` at startup. Use Alembic migrations before production deployment.

## Security notes

- The `.env` file is excluded from the delivered source package.
- JWTs are stored in browser localStorage in this starter implementation. For a production deployment, consider secure HttpOnly cookies, refresh-token rotation, rate limiting, email verification and password-reset flows.
- Deploy the frontend and API over HTTPS and restrict CORS to the exact production frontend origin.


## Pesapal API 3.0 (sandbox first)

AgentFlow supports one-time Pesapal checkout for paid marketplace bots. Checkout is created by FastAPI, the customer pays on Pesapal's hosted page, and the backend verifies the transaction status before installing the bot. The browser callback alone never unlocks a purchase.

Add these environment variables to the Render backend service:

```env
PESAPAL_CONSUMER_KEY=your_sandbox_consumer_key
PESAPAL_CONSUMER_SECRET=your_sandbox_consumer_secret
PESAPAL_BASE_URL=https://cybqa.pesapal.com/pesapalv3
PUBLIC_BASE_URL=https://ai-agent-1-2bc0.onrender.com
CLIENT_ORIGIN=https://ai-agent-three-sandy.vercel.app
```

Use sandbox credentials only with the sandbox base URL. The first checkout automatically registers the IPN endpoint and stores its returned ID in PostgreSQL. Do not manually create another IPN unless you change the public callback URL. After sandbox tests pass and a live merchant account is approved, replace the credentials and set `PESAPAL_BASE_URL=https://pay.pesapal.com/v3`. Never put Pesapal secrets in Vite variables or frontend code.

The current payment flow covers individual paid marketplace bots. Subscription renewals/recurring charges are a separate follow-up integration.
