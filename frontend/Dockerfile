# syntax=docker/dockerfile:1
# Образ фронтенда: сборка Vite → статика в nginx, /api проксируется на бэкенд
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# secret ca — необязательный сертификат прокси, как в Dockerfile бэкенда
RUN --mount=type=secret,id=ca \
    if [ -s /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca npm_config_cafile=/run/secrets/ca; fi; \
    npm ci --no-audit --no-fund
COPY . .
# пустой адрес API: запросы идут на тот же хост (/api/...), nginx отправит их в контейнер api
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
