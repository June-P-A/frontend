# June web app

Next.js front end for June. **How to use June** (the web pages, Telegram commands and privacy) is in the [main README](../README.md).

```bash
npm run hash-password   # first time: paste the printed line into .env.local
npm run dev             # http://localhost:3000  (the backend must be running)
```

`.env.local` needs `BACKEND_URL`, `JUNE_SERVICE_KEY` (the same value as the backend), `JUNE_SESSION_SECRET` and `JUNE_OWNER_PASSWORD_HASH`. See [.env.example](.env.example).
