# Contexto: ASE251S4_T05-fe   |  --build-context conf=aws-levantamiento/docker
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ENV VITE_API_URL=/api VITE_ANALYTICS_URL=/api/v1/analytics VITE_BASE_PATH=/
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY --from=conf nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
