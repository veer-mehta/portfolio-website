FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --chmod=755 status/status.sh /docker-entrypoint.d/90-status.sh

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
