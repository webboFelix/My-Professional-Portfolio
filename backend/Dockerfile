FROM node:20-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:20-bookworm-slim AS runner
ENV NODE_ENV=production \
    PORT=5000 \
    LIBREOFFICE_PATH=soffice

# LibreOffice and fonts are required for PowerPoint-to-PDF preview conversion.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libreoffice-impress fonts-liberation \
    && fc-cache -f \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY migrations ./migrations
COPY src ./src

# The data directory remains writable for current document workflows and future
# local persistence, while Docker can mount it as a named volume.
RUN mkdir -p /app/data \
    && chown -R node:node /app

USER node
EXPOSE 5000

# This readiness check verifies both the HTTP process and Turso connectivity.
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=4 \
  CMD node -e "fetch('http://127.0.0.1:5000/api/health').then(async r=>{const b=await r.json().catch(()=>null); if(!r.ok||b?.database!=='connected')process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
