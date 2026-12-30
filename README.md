<div align="center">

# ZONE 53

**A closed circle of the world's 53 finest robotics visionaries.**

*Robotics is the art form of tomorrow.*

### [zone53.eu](https://zone53.eu)

[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![React Router](https://img.shields.io/badge/React_Router-8-CA4245?logo=reactrouter&logoColor=white)](https://reactrouter.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-black?logo=express&logoColor=white)](https://expressjs.com/)

</div>

ZONE 53 has 53 seats, and robotics visionaries can apply to take one. This repository holds the one-page site and the small API that delivers applications to a private Telegram chat. ZONE 53 is an initiative of [Epikor](https://epikor.eu/).

## The site

- **Idea space**: robots drawn as point clouds that the camera flies through. Dots react to the pointer, and a click sends out a shockwave. It runs on Canvas 2D, with no 3D library.
- **Seats graph**: all 53 seats, showing which are taken and which are open.
- **Application form**: opens over the page and accepts a portfolio link or a file.
- **Accessibility**: a skip link, and support for `prefers-reduced-motion`.

## Quickstart

You need Node.js 22.22 or newer. Docker is optional.

```bash
git clone https://github.com/pavlovus/zone53.git
cd zone53
```

Start the backend:

```bash
cd backend
npm install
cp .env.example .env   # then add your Telegram bot token and chat ID
npm run dev            # http://localhost:4000
```

Start the frontend in a second terminal:

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

The Vite dev server proxies `/api/*` to `http://localhost:4000`. Without Telegram credentials the site still runs, but submitting the form returns `server_misconfigured`.

### Environment variables

| Variable | Service | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `TELEGRAM_BOT_TOKEN` | backend | none | Bot that sends the applications |
| `TELEGRAM_CHAT_ID` | backend | none | Chat that receives them |
| `FRONTEND_URL` | backend | `http://localhost:3000` | Allowed CORS origins, comma-separated |
| `PORT` | both | `4000` backend, `3000` frontend | Port to listen on |
| `BACKEND_URL` | frontend | `http://localhost:4000` | Where the production server forwards `/api/*` |

## How it works

```
Browser ──► Frontend (Express, :3000) ──► prerendered page and assets
                     │
                     └── /api/* ──► Backend (Express, :4000) ──► Telegram Bot API
```

The page is prerendered to static HTML at build time. The backend has no database: it validates each application, forwards it to Telegram and stores nothing. Telegram credentials exist only in the backend.

| Part | Built with |
| :--- | :--- |
| Frontend | React 19, React Router 8, Vite 8, Tailwind CSS 4, Canvas 2D |
| Backend | Express 5, Zod 4, Helmet, express-rate-limit |
| Tests | Vitest, Supertest |

## Project structure

```
zone53/
├── frontend/
│   ├── app/
│   │   ├── routes/home.tsx     # the page and its SEO tags
│   │   ├── components/ui/      # IdeaSpace, DotLogo, ApplyModal, ApplyButton, Cursor
│   │   ├── root.tsx            # HTML shell, fonts, icons
│   │   └── app.css             # styles
│   ├── public/                 # fonts, media, icons, sitemap
│   └── server.js               # production server and /api proxy
├── backend/
│   ├── src/
│   │   ├── routes/             # apply, lead, health
│   │   ├── schemas/            # Zod validation
│   │   ├── services/           # Telegram messages and file uploads
│   │   └── middleware/         # rate limit, content type, errors
│   └── tests/
├── legacy/                     # the original static landing page
└── docker-compose.yml
```

`components/sections`, `components/webgl` and `components/dossier` belong to an earlier version of the site and are not used by the current page.

## API

### `POST /api/apply`

Receives an application as `multipart/form-data`, or as `application/json` when there is no file.

| Field | Required | Rules |
| :--- | :--- | :--- |
| `name` | yes | 2–100 characters |
| `email` | yes | valid email, up to 150 characters |
| `social` | yes | handle or link, 2–300 characters |
| `portfolio` | this or `file` | link, up to 300 characters |
| `file` | this or `portfolio` | PDF, PNG, JPG, JPEG, WebP or ZIP, up to 10 MB |
| `mindset` | yes | 30–1500 characters |
| `source` | no | how they found ZONE 53, up to 300 characters |
| `hp_field` | no | honeypot, must stay empty |

```bash
curl http://localhost:4000/api/apply \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Ada Example",
    "email": "ada@example.com",
    "social": "@ada",
    "portfolio": "https://example.com/robots",
    "mindset": "A robot should explain itself through the way it moves."
  }'
```

A successful request returns `{"ok": true, "message": "Application received"}`. Errors return `{"ok": false, "error": "<code>"}`:

| Status | Code | Cause |
| :--- | :--- | :--- |
| 400 | `validation_error` | A field or the file breaks the rules; see `details` |
| 400 | `invalid_json`, `invalid_form_data` | The body could not be parsed |
| 413 | `payload_too_large` | The body is over the limit: 10 KB for JSON, about 10 MB for form data |
| 415 | `unsupported_media_type` | The body is neither JSON nor form data |
| 429 | `rate_limit_exceeded` | More than 5 submissions in 15 minutes from one IP |
| 500 | `server_misconfigured` | Telegram credentials are missing |
| 502 | `telegram_dispatch_failed` | Telegram rejected the message or timed out |

### Other endpoints

- `GET /health` on the backend reports status and uptime.
- `POST /api/lead` is the investor inquiry endpoint from the earlier site. It still works, but the current page does not use it.

### Abuse protection

- Submissions are limited per IP, and the limit is shared by `/api/apply` and `/api/lead`.
- Bots that fill the honeypot get a normal success response, and nothing is sent.
- User input is HTML-escaped before it goes into a Telegram message.

## Tests and checks

```bash
cd backend && npm test && npm run typecheck
```

```bash
cd frontend && npm run typecheck && npm run build
```

## Deployment

```bash
export TELEGRAM_BOT_TOKEN="your_bot_token"
export TELEGRAM_CHAT_ID="your_chat_id"
export FRONTEND_URL="https://zone53.eu"

docker compose up -d --build
```

The frontend listens on port 3000 and the backend on port 4000. Put a reverse proxy with HTTPS in front of the frontend; it forwards API requests to the backend itself.

## License

The code is released under the [MIT License](LICENSE).
