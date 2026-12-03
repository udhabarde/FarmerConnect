# frontend-v2

React 19 + Vite frontend for the Farmers Registration Portal. It talks to the Spring Boot API in
`../farmersApp`. The full setup (databases, backend, this app) is in [`../README.md`](../README.md).

```bash
npm install
npm run dev       # http://localhost:5173, /api is proxied to http://localhost:8080
npm run lint
npm run build     # output in dist/
```

Pages: `/` home, `/register`, `/verify-otp`, `/registration-status`, `/login`, `/admin` (admin only),
`/admin/request/:id` (admin only) and the member dashboard under `/dashboard` (any approved user):

| Page | Who | What it does |
| --- | --- | --- |
| `/dashboard` | all members | Farmers see product totals and recent products; buyers / delivery partners see a welcome page |
| `/dashboard/products` | farmers | Product cards with search and category filter |
| `/dashboard/products/new`, `/:id/edit` | farmers | Add or edit a product (photo, price, quantity, unit) |
| `/dashboard/profile` | all members | Registered details (PAN is masked) |
| `/dashboard/password` | all members | Change the temporary password |

Code layout: `src/services` (API calls, login session), `src/utils` (validation, money / date formatting),
`src/components` (layouts, `FormField`, `ProtectedRoute`, product card and image), `src/hooks`, `src/pages`
(`src/pages/dashboard` for the member dashboard).

Design: tokens (colours, fonts) are at the top of `src/index.css`; component styles are in `src/App.css`. Fonts
(Bitter and Hind) come from the `@fontsource` packages, so nothing is loaded from the internet.
