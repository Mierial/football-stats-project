FROM node:22-alpine as build

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build 

FROM caddy:2
COPY --from=build /app/dist /srv/frontend
