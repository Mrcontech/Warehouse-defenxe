# Image for Railway. The dashboard is Node; the "Run ETL" button also needs Python.
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 python3-venv \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY warehouse/requirements.txt warehouse/
RUN python3 -m venv .venv && .venv/bin/pip install --no-cache-dir -r warehouse/requirements.txt

COPY . .
RUN npm run build

ENV NODE_ENV=production PYTHON_BIN=/app/.venv/bin/python
CMD ["node", "scripts/railway.mjs"]
