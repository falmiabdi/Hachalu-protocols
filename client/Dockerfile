# syntax=docker/dockerfile:1
# StarGebeya frontend — Vite build, served by nginx.
# VITE_API_URL is baked in at build time. Pass it via build-args.

FROM node:20-alpine AS build
WORKDIR /app

# Vite reads VITE_* vars from the build environment.
# Default points at the docker-compose service name; override at build time
# for any other target (e.g. --build-arg VITE_API_URL=https://api.example.com).
ARG VITE_API_URL=http://localhost:5000
ENV VITE_API_URL=${VITE_API_URL}

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
