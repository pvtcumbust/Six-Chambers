FROM node:20-alpine
WORKDIR /app
COPY package.json server.js accounts.js ./
COPY public ./public
# Accounts are saved in DATA_DIR. Mount a persistent disk there, or use UPSTASH_REDIS_REST_URL / _TOKEN instead.
# (Runs as root on purpose: hosted disks are usually mounted root-owned and a non-root user could not write to them.)
RUN mkdir -p /app/data
ENV NODE_ENV=production PORT=3000 TRUST_PROXY=1 DATA_DIR=/app/data
EXPOSE 3000
CMD ["node", "server.js"]
