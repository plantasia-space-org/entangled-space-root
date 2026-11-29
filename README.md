# Entangled Space Root

Landing page and interactive prototype for Entangled Space.

## Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui

## Local Development

```bash
npm install
npm run dev
```

The local development server is configured for:

`https://local.plantasia.space:5175`

## Current Scope

- Editorial landing page for Entangled Space
- Snail Factor visualization and keyboard prototype
- Waitlist and contact forms posting to mycelium, with an ALTCHA captcha
- Contact dialog with query-param access
- Local HTTPS dev setup aligned with the Plantasia Space environment

## Forms

The waiting list and contact forms post straight to mycelium (PLA-782):
`https://api.plantasia.space/v1/forms/public/entangled-space-waiting-list` and
`.../entangled-space-contact` in the build, `https://dev-api.local.plantasia.space/...` under
`vite` (set in `src/features/landing/forms.ts`, no env variable).

Each submission carries the anti-spam `check` block and an ALTCHA `captchaToken`, solved in the
browser against a challenge from `.../entangled-space-captcha`. No secret is ever in the browser.
