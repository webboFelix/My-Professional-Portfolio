FROM node:20-alpine AS dependencies
WORKDIR /app
# Reproduce the lockfile exactly so builds use the audited dependency graph.
COPY package.json package-lock.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
# Public Next.js values may be build-time variables, but no private secret belongs here.
ARG BACKEND_API_URL=http://api:5000/api
ARG NEXT_PUBLIC_AUTHOR_NAME
ARG NEXT_PUBLIC_AUTHOR_HANDLE
ARG NEXT_PUBLIC_AUTHOR_HEADLINE
ARG NEXT_PUBLIC_AUTHOR_TITLE
ARG NEXT_PUBLIC_AUTHOR_BIO
ARG NEXT_PUBLIC_LOCATION
ARG NEXT_PUBLIC_CONTACT_EMAIL
ARG NEXT_PUBLIC_PHONE
ARG NEXT_PUBLIC_GITHUB_URL
ARG NEXT_PUBLIC_LINKEDIN_URL
ARG NEXT_PUBLIC_BRAND_NAME
ARG NEXT_PUBLIC_SECTOR
ARG NEXT_PUBLIC_CLEARANCE_LEVEL
ARG NEXT_PUBLIC_RESUME_URL
ENV BACKEND_API_URL=${BACKEND_API_URL} \
    NEXT_PUBLIC_AUTHOR_NAME=${NEXT_PUBLIC_AUTHOR_NAME} \
    NEXT_PUBLIC_AUTHOR_HANDLE=${NEXT_PUBLIC_AUTHOR_HANDLE} \
    NEXT_PUBLIC_AUTHOR_HEADLINE=${NEXT_PUBLIC_AUTHOR_HEADLINE} \
    NEXT_PUBLIC_AUTHOR_TITLE=${NEXT_PUBLIC_AUTHOR_TITLE} \
    NEXT_PUBLIC_AUTHOR_BIO=${NEXT_PUBLIC_AUTHOR_BIO} \
    NEXT_PUBLIC_LOCATION=${NEXT_PUBLIC_LOCATION} \
    NEXT_PUBLIC_CONTACT_EMAIL=${NEXT_PUBLIC_CONTACT_EMAIL} \
    NEXT_PUBLIC_PHONE=${NEXT_PUBLIC_PHONE} \
    NEXT_PUBLIC_GITHUB_URL=${NEXT_PUBLIC_GITHUB_URL} \
    NEXT_PUBLIC_LINKEDIN_URL=${NEXT_PUBLIC_LINKEDIN_URL} \
    NEXT_PUBLIC_BRAND_NAME=${NEXT_PUBLIC_BRAND_NAME} \
    NEXT_PUBLIC_SECTOR=${NEXT_PUBLIC_SECTOR} \
    NEXT_PUBLIC_CLEARANCE_LEVEL=${NEXT_PUBLIC_CLEARANCE_LEVEL} \
    NEXT_PUBLIC_RESUME_URL=${NEXT_PUBLIC_RESUME_URL} \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Execute as a non-root account to reduce the impact of a container compromise.
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

# The standalone server contains runtime dependencies and the compiled application.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

# Node's built-in fetch avoids adding curl solely for container health checks.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
