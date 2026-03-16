@echo off
set "DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/context_engine?schema=public"
set "API_HOST=0.0.0.0"
set "API_PORT=4000"
node apps\api\dist\server.js
