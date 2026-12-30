# ZONE 53: Architecture Context

> **Status**: single source of truth for architecture and API contracts
> **Audience**: AI coding agents and developers
> **Related**: [README.md](README.md) for setup, [PRODUCT.md](PRODUCT.md) for audience and positioning. Visual design is out of scope here.

---

## 1. What ZONE 53 Is

**ZONE 53 is a closed circle of the world's 53 finest robotics visionaries.** Visionaries apply on the site to become one of the 53. The manifesto is *"Robotics is the art form of tomorrow."*

The product is one page and one form. It is an initiative of [Epikor](https://epikor.eu/).

### 1.1 Earlier versions

The site was previously an investor page for an AR and robotics hangar near Warsaw, and then a robot design lab. The one-page site replaced both in December 2026. Do not bring back their copy, such as investment tickets, partner benefits, tariffs, the clearance dossier or the AR thesis, unless asked.

Background from that period, which the current page does not mention: the physical hangar near Warsaw, the [Alien Bazaar](https://www.alienbazaar.com/) hardware movement, and the Epikor lore (the Mask, the city of Herma).

---

## 2. Repository Structure

```
zone53/
├── frontend/                   # React 19 + React Router 8 + Vite 8 + Tailwind CSS 4
│   ├── app/
│   │   ├── routes/home.tsx     # the page, SEO tags, seat numbers, contact email
│   │   ├── components/ui/      # components of the current page (see 3.3)
│   │   ├── root.tsx            # HTML shell, fonts, icons
│   │   └── app.css             # Tailwind import, tokens, styles
│   ├── public/                 # fonts, media, icons, robots.txt, sitemap.xml
│   ├── server.js               # production server and /api proxy
│   └── react-router.config.ts  # ssr: true, prerender: ["/"]
├── backend/                    # stateless Express 5 API
│   ├── src/
│   │   ├── routes/             # apply, lead, health
│   │   ├── schemas/            # Zod schemas and file limits
│   │   ├── services/           # Telegram messages and file uploads
│   │   ├── middleware/         # rate limit, content type, errors
│   │   ├── config/env.ts       # environment validation
│   │   ├── app.ts              # Express app
│   │   └── index.ts            # startup and graceful shutdown
│   └── tests/                  # Vitest + Supertest
├── legacy/                     # original static landing page, read-only
└── docker-compose.yml
```

---

## 3. Frontend

### 3.1 Rendering

* `/` is the only route. It is prerendered to `build/client/index.html` at build time.
* `server.js` serves the static build and passes other requests to React Router.

### 3.2 API proxy

`server.js` forwards `/api/*` to `BACKEND_URL` (default `http://localhost:4000`).

* JSON bodies are parsed and sent again. All other bodies, including form uploads, are streamed through, so they can reach the backend without `Content-Length`.
* The client IP is passed in `X-Forwarded-For`; the backend needs it for rate limiting.
* If the backend cannot be reached, the proxy returns `502 backend_unreachable`.

In development, the Vite dev server proxies `/api` instead (`vite.config.ts`).

### 3.3 Components of the current page

| Component | Role |
| :--- | :--- |
| `IdeaSpace` | Background of point-cloud robots, Canvas 2D |
| `ideaShapes.ts` | Builds the robot and logo point clouds |
| `DotLogo` | The 53 logo made of dots |
| `Zone53Logo` | SVG logo in the header |
| `ApplyButton` | Button with the dot-sweep hover effect |
| `ApplyModal` | Application form |
| `Cursor` | Custom cursor for mouse and trackpad |

The seats graph lives in `home.tsx`. Its numbers are the constants `SEATS` and `TAKEN`, edited by hand.

Elements marked `data-avoid` are the text and controls the animation should keep clear of.

**Unused code**: `components/sections/`, `components/webgl/` and `components/dossier/` belong to earlier versions. The `three` dependency is used only by `components/webgl/`.

---

## 4. Backend

* Node.js, ES modules, Express 5, strict TypeScript.
* **No database.** Each application is validated, sent to Telegram and not stored.
* CORS allows the origins in `FRONTEND_URL` (comma-separated), plus `http://localhost:3000` and `http://localhost:5173`.
* `trust proxy` is set to `1`, so `req.ip` comes from the last proxy hop.

---

## 5. API Contracts

### 5.1 `POST /api/apply`

Used by the current page. Accepts `multipart/form-data`, or `application/json` when there is no file.

| Field | Required | Constraints |
| :--- | :--- | :--- |
| `name` | yes | 2–100 characters |
| `email` | yes | valid email, up to 150 characters |
| `social` | yes | 2–300 characters |
| `portfolio` | this or `file` | up to 300 characters |
| `file` | this or `portfolio` | `pdf`, `png`, `jpg`, `jpeg`, `webp` or `zip`, up to 10 MB |
| `mindset` | yes | 30–1500 characters |
| `source` | no | up to 300 characters |
| `hp_field` | no | honeypot, must stay empty |

Success: `200 { "ok": true, "message": "Application received" }`.

The form in `ApplyModal.tsx` repeats some of these rules for quick feedback. The backend schema (`designer.schema.ts`) decides, so change both together.

Telegram receives a text message with the answers, timestamp, IP and user agent. If there is a file, it follows as a separate document. If the document fails after the text was sent, the request returns `502` although the text has already arrived.

### 5.2 Errors

Errors have the form `{ "ok": false, "error": "<code>" }`, sometimes with `message` or `details`.

| Status | Code |
| :--- | :--- |
| 400 | `validation_error`, `invalid_json`, `invalid_form_data` |
| 413 | `payload_too_large` (10 KB for JSON; 10 MB plus 64 KB for form data) |
| 415 | `unsupported_media_type` |
| 429 | `rate_limit_exceeded` |
| 500 | `server_misconfigured` (Telegram credentials missing), `internal_server_error` |
| 502 | `telegram_dispatch_failed` |

### 5.3 `POST /api/lead` (earlier site)

Investor inquiries, JSON only. It still works and has tests, but the current page does not call it. Required: `name`, `email`, `phone`, `investment_amount`. Optional: `website`, `comment`. Honeypots: `hp_field`, `trap_website`. The contract is in `lead.schema.ts`.

### 5.4 `GET /health`

Returns `status`, `service`, `uptime`, `environment` and `timestamp`. It is served by the backend only and is not proxied by the frontend.

---

## 6. Security and Abuse Protection

1. **Validation**: Zod checks every submission on the backend.
2. **Rate limit**: 5 submissions per 15 minutes per IP, shared by `/api/apply` and `/api/lead`.
3. **Honeypot**: filled honeypots get a normal `200`, and nothing is sent to Telegram.
4. **Upload size**: bytes are counted as they arrive, so a missing `Content-Length` does not bypass the limit.
5. **File type**: checked by extension only. File contents are not scanned.
6. **Escaping**: all user input is HTML-escaped before it goes into a Telegram message.
7. **Secrets**: `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` exist only in the backend environment.

---

## 7. Deployment

* `docker-compose.yml` runs the frontend on port 3000 and the backend on port 4000.
* Put a reverse proxy with HTTPS in front of the frontend, which forwards API calls itself.
* Hosting the page as static files also works if the host routes `/api/*` to the backend.

Environment variables are listed in [README.md](README.md#environment-variables).

---

## 8. Rules for Contributors and AI Agents

1. **Keep this file current**: when architecture, routes or API contracts change, update `FULL_CONTEXT.md` first.
2. **Respect boundaries**: `frontend/` must not import from `backend/` or `legacy/`. Copy assets into `frontend/public/` instead.
3. **Do not change `legacy/`**: it is an archive.
4. **Keep types strict**: no `any` in data models or API handlers.
5. **Check before finishing**: `npm run typecheck` and `npm run build` must pass in both packages, and `npm test` in `backend/`.
6. **Update the sitemap**: set `lastmod` in `frontend/public/sitemap.xml` when the page content changes.
