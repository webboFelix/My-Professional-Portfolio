FROM node:20-bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends libreoffice-impress fonts-liberation \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 4000
CMD ["node", "src/server.js"]
