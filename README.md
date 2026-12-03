# Watchtower

A monitoring dashboard for my own live projects - uptime, TLS certificate
expiry, and security-header coverage, checked automatically on a schedule
and shown on one page.

## Why

I'd already hardened one of my projects (the phishing detector) with rate
limiting, security headers and a Docker deploy. Watchtower reuses that
same thinking - but points it at *every* project I run, continuously,
instead of being a one-off audit.

## What it checks, per site

- **Uptime** - is it responding, with what status code and how fast
- **TLS** - days remaining before the certificate needs renewing
- **Security headers** - CSP, HSTS, X-Content-Type-Options, X-Frame-Options,
  Referrer-Policy, Permissions-Policy - scored out of 100, with the exact
  headers that are missing shown on the card (no black-box grade)

## Stack

- Node.js + Express (API and dashboard)
- PostgreSQL (check history)
- Plain HTML/CSS/JS dashboard (no framework needed for a page this size)
- Deployed on Render: a free web service for the dashboard/API, and a
  free Render Cron Job that runs the checks every 15 minutes

## Running it locally

```
npm install
cp .env.example .env   # fill in DATABASE_URL
npm run check           # runs one round of checks
npm run dev              # starts the dashboard at localhost:3000
```

## Adding a site to monitor

Edit `src/targets.js` — one line per site, no other changes needed.
