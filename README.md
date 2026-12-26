# TitroTech
1. MongoDB Atlas: create a cluster and a database user with readWrite on `titrotech` only; allow your server IP under Network Access; copy the URI.
2. Copy `.env.example` to `.env`. Set `MONGO_URI` to the rotated Atlas connection string and set `JWT_SECRET` (`openssl rand -hex 32`). The app explicitly selects the `titrotech` database. Keep credentials out of source files and chat.
3. `npm install`
4. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters) in `.env`, then run `npm run create-admin`.
5. `npm start` -> site at /, dashboard at /admin.html
Deploy: Render/Railway (Node). Frontend and API ship together. Set env vars there, NODE_ENV=production.
Chat: common TitroTech service, pricing, and portfolio questions work without an AI key. Set AI_API_KEY for open-ended AI responses. The assistant shares contact details only when a visitor asks for them. PDF: generated server-side with PDFKit.
Backups: enable Atlas backup (paid tiers) or schedule mongodump; test a restore.
Remaining risks: no 2FA, sessions not revocable before 2h expiry, no file uploads (use image URLs). No site is unhackable.
