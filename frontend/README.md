# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## Paystack callback on Hostinger

Set `PAYSTACK_CALLBACK_URL` in the backend environment to
`https://villadavincihotel.com/payment/callback`. Build the frontend with
`npm run build` and upload the contents of `dist` to Hostinger's `public_html`,
including the hidden `.htaccess` file. Its rewrite rule serves the React app for
the callback path so the app can verify Paystack's returned transaction reference.

Set `VITE_API_URL` when building the frontend for a separate backend host, using
the backend origin (for example, `https://api.example.com`). The frontend adds
the `/api` prefix automatically. When the frontend and backend share an origin,
leave `VITE_API_URL` unset so requests use `/api` on that origin. The backend's
`CLIENT_URL` or `ALLOWED_ORIGINS` must include the deployed frontend origin.
Localhost API URLs are ignored in production builds; a separate frontend host
must be built with its public backend origin. Never put `MONGODB_URI`,
`PAYSTACK_SECRET_KEY`, or other backend credentials in frontend configuration.

## Daily travel newsletter

The newsletter stores subscribers in MongoDB, sends from the backend's configured
SMTP account, and runs daily between 09:00 and 09:59 Africa/Lagos while the backend
process is running. Set `CLIENT_URL` to the deployed frontend origin so unsubscribe
links return to the site. Emails contain hotel room rates, GOV.UK travel-advice
updates (Open Government Licence v3.0), and a USD/NGN reference rate from Frankfurter.
