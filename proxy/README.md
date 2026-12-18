# REDLINE proxy server

A copy of Mercury Workshop's [Scramjet-App](https://github.com/MercuryWorkshop/Scramjet-App)
(AGPL-3.0, see `LICENSE`) with a few additions so the REDLINE website can use it:

- `/redline/go#<url-encoded address>` is the page REDLINE shows in its Browser viewer. It starts Scramjet
  and loads the address, and reports loading or errors back to REDLINE.
- `/redline/health` returns JSON (with CORS) so REDLINE's connection check can confirm the server is up.
- `ALLOWED_ORIGINS` (environment variable, space separated) lists the sites allowed to embed the proxy
  and to use its Wisp WebSocket relay. Other websites are refused.

It needs a host that runs Node 20+ with WebSockets over HTTPS (Render, Railway, Fly.io, a VPS).
Vercel can't run it.

## Deploy on Render

1. Render dashboard → **New → Blueprint** → choose this repository. `render.yaml` in the repo root
   sets up a free web service from this folder.
2. When it's live, copy its address (for example `https://redline-proxy.onrender.com`).
3. On REDLINE, open **Proxy → New proxy**, pick **Scramjet server**, paste the address and connect.

Render's free plan sleeps after 15 minutes without traffic; the first visit after that takes up to a
minute while it wakes up.

## Run locally

```
npm install
npm start          # http://localhost:8080
```
