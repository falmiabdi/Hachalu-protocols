# Docker & CI/CD

Local-dev orchestration with `docker compose`, plus a GitHub Actions workflow that builds and publishes both images to Docker Hub on every push to `main`. MongoDB stays on Atlas in all environments — no Mongo container.

---

## What's in here

| File | Purpose |
| --- | --- |
| `server/Dockerfile` | Builds the Node 20 Express API image. Entry: `server.js`, port 5000. |
| `server/.dockerignore` | Keeps `node_modules`, `.env`, scripts out of the image. |
| `client/Dockerfile` | Vite build → nginx static serve. `VITE_API_URL` is a build arg. |
| `client/nginx.conf` | SPA fallback to `index.html`, long-cache for `/assets`, no-cache for `index.html`. |
| `client/.dockerignore` | Keeps `node_modules`, `dist`, `.env*` out of the build context. |
| `docker-compose.yml` | Brings up `server` + `client` for local dev. |
| `.github/workflows/docker-publish.yml` | Builds and pushes both images to Docker Hub on push to `main`. |

---

## Run locally

```bash
docker compose up --build
```

| Service | URL |
| --- | --- |
| Client | http://localhost:3000 |
| Server | http://localhost:5000 |

The server reads `server/.env` (MongoDB Atlas, Brevo, Cloudinary, JWT secret, etc.) — keep that file populated as you do today. The client image is built with `VITE_API_URL=http://localhost:5000` so the browser (running on your host) hits the host-exposed server port.

Stop everything:

```bash
docker compose down
```

Rebuild only one service after a code change:

```bash
docker compose up -d --build server
docker compose up -d --build client
```

---

## CI/CD: Docker Hub publish

The workflow `.github/workflows/docker-publish.yml` runs on:

- Push to `main`
- Manual `workflow_dispatch` from the Actions tab

It builds both images and pushes them tagged `:latest` and `:<short-sha>` (e.g. `:f8bca8d`).

### Required GitHub repo secrets

Settings → Secrets and variables → Actions → **Secrets**:

| Secret | Value |
| --- | --- |
| `DOCKERHUB_USERNAME` | Your Docker Hub username |
| `DOCKERHUB_TOKEN` | A Docker Hub access token — **not** your password. Create at https://hub.docker.com/settings/security → New Access Token (read/write/delete scope). |

### Optional repo variables

Settings → Secrets and variables → Actions → **Variables**:

| Variable | Default | Purpose |
| --- | --- | --- |
| `IMAGE_NAMESPACE` | `DOCKERHUB_USERNAME` | Publish under an org instead of your personal namespace. |
| `CLIENT_VITE_API_URL` | `http://localhost:5000` | API URL baked into the client build. Set this to your production API URL (e.g. `https://api.stargebeya.com`) so the published client image talks to the right backend. |

### Published image names

- `<namespace>/stargebeya-server:latest`
- `<namespace>/stargebeya-server:<short-sha>`
- `<namespace>/stargebeya-client:latest`
- `<namespace>/stargebeya-client:<short-sha>`

---

## Secrets are NOT baked into images

`server/.env` is excluded by `server/.dockerignore`. The server container reads its env from `docker compose`'s `env_file:` directive locally, and from whatever runtime env you inject in production (e.g. `docker run --env-file …`, Kubernetes secrets, the hosting platform's secret manager).

Never put real credentials into the Dockerfile or commit them to the repo.

---

## Next steps (when you're ready to deploy)

This setup builds and stores images but does not yet deploy them. When you pick a target, add a second job to the workflow:

- **VPS**: SSH in, `docker compose pull && docker compose up -d`.
- **Render / Railway / Fly**: point the service at the Docker Hub image, or have them build directly from this repo's Dockerfile.
- **AWS ECS / DigitalOcean App Platform**: push images to ECR / DOCR instead of Docker Hub (swap the registry steps) and trigger a service update.
