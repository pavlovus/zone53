# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 19, TypeScript 5.9, React Router 8 in framework mode (Vite 8), Tailwind CSS 4, Canvas 2D, and an Express 5 production server (`frontend/server.js`). A separate Express 5 API (`backend/`) handles applications.

## Users

* **Primary**: robotics visionaries who want to become one of the 53. The form speaks to people who design robots: it asks for a portfolio and their approach to designing robots.
* **Secondary**: anyone who hears about ZONE 53 and wants to know what it is, or to get in touch by email.

Investors and corporate partners were the audience of the earlier site. The current page does not address them.

## Product Purpose

ZONE 53 is a closed circle of the world's 53 finest robotics visionaries. The one-page site:

1. Says what ZONE 53 is in a single sentence.
2. Shows that places are limited: 53 seats, 3 taken, 50 open.
3. Lets a visionary apply without leaving the page.

## Positioning

The number is the idea: there are 53 seats and no more. The manifesto is one line: *"Robotics is the art form of tomorrow."* Robots are treated as creative work, so applicants are asked for their work and their thinking.

ZONE 53 is an initiative of [Epikor](https://epikor.eu/).

## Operating Context

Visitors arrive on desktop or on a phone, often from a shared link. The whole site is one screen with no scrolling story, so the message, the seats and the Apply button must be clear at a glance. The custom cursor appears only with a mouse or trackpad.

## Capabilities and Constraints

* **One page**: `/` is the only route, prerendered to static HTML.
* **English only.**
* **No database**: applications are validated and forwarded to a private Telegram chat.
* **Portfolio is required** as a link or a file (PDF, PNG, JPG, WebP or ZIP, up to 10 MB).
* **Seat numbers are set by hand**: `SEATS` and `TAKEN` in `frontend/app/routes/home.tsx`. Update `TAKEN` when a seat is filled.
* **Reduced motion**: animations respect `prefers-reduced-motion`.

## User Journey

1. **Arrive**: the 53 logo gathers out of dots above the title, while point-cloud robots drift past in the background.
2. **Understand**: title, manifesto line and seats graph.
3. **Apply**: the button opens a form over the page with name, email, social media, portfolio, mindset and an optional "How did you find out about Zone 53?".
4. **Confirm**: the form is replaced by a thank-you message saying the team will reply by email. If sending fails, the form keeps the answers and offers the contact email.

## Brand Commitments

* **Colors**: black (`#000000`), white (`#FFFFFF`) and Epikor yellow (`#FFCC00`).
* **Type**: Helvetica Neue for the title and text, JetBrains Mono for small labels. Druk survives only as lettering in the link preview image.
* **Logo**: the 53 inside a diamond. The diamond repeats in the seats graph and the cursor.
* **Voice**: short, plain and confident. No sales language.

## Evidence on Hand

* Link preview image, with the yellow hangar under the ZONE 53 lettering: `frontend/public/media/sky.webp`.
* Logo: `frontend/public/media/logo.webp` and `Zone53Logo.tsx`.
* Point-cloud robots: `frontend/app/components/ui/ideaShapes.ts`.
* Hangar photos and video from the earlier site: `legacy/assets/`. The current page does not show them.

## Product Principles

1. **One idea per screen**: anything that does not help a visitor understand the circle or apply stays off the page.
2. **Copy comes first**: the animation keeps clear of the text and never blocks reading or applying.
3. **Motion has a subject**: the dots form robots and the logo, not generic decoration.
4. **Honest scarcity**: the seats graph shows the real count.
5. **Ask only what is needed**: every required field helps judge an application.
