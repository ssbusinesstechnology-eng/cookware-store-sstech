# Cookware Store

Online cookware store built with React, Vite and Supabase, with M-Pesa payments.

## Run locally

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env.local` and fill in the Supabase URL and anon key.
3. Run `npm install`, then `npm run dev`.

## Environment variables

See `.env.example`. Never commit `.env` or `.env.local`.
M-Pesa secrets belong in Supabase secrets, never in `VITE_` variables.

## Folders

- `src/` the website
- `supabase/migrations/` database setup scripts, run in number order
- `supabase/functions/` M-Pesa payment functions
- `docs/` project notes; `docs/old/` archived guides from the original build
