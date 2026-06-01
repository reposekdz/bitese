---
name: Bitese Socket URL
description: Socket.IO URL configuration — why frontend connects directly to port 8000
---

## Socket URL
Frontend connects to `http://localhost:8000` (backend port), not 5000 (frontend/CRA port).

## Why
CRA's http-proxy-middleware (package.json `"proxy"`) handles HTTP API calls on port 5000 → 8000.
But WebSocket connections (Socket.IO) bypass the CRA proxy and must connect directly to port 8000.

## How to apply
- In frontend/src/services/socket.js: `const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:8000';`
- For production: set `REACT_APP_SOCKET_URL` env var to the backend's public URL
