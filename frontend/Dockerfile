FROM node:22-alpine

WORKDIR /app
COPY package.josn ./
RUN npm install
COPY . .
RUN npm run build 

FROM caddy:2
COPY --from=build /app/dist /srv/frontend