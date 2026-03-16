# Infrastructure Notes

## Local

- PostgreSQL runs through the root `docker-compose.yml`
- The API expects `DATABASE_URL`
- The dashboard and demo-agent call the API through `CONTEXT_ENGINE_API_URL`

## DigitalOcean Deployment Notes

- Deploy PostgreSQL on DigitalOcean Managed Databases
- Deploy `apps/api` as an App Platform service or a container workload
- Deploy `apps/dashboard` as a Next.js App Platform service with `NEXT_PUBLIC_CONTEXT_ENGINE_API_URL`
- Run Prisma migrations during release
- Point the demo-agent at the public API URL for hackathon demonstrations
