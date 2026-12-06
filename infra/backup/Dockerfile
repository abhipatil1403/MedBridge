FROM postgres:17-alpine
RUN apk add --no-cache nodejs npm
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY backup.mjs .
CMD ["node","backup.mjs"]
