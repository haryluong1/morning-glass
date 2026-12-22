FROM node:24-bookworm-slim AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/
RUN npm ci --include=dev --no-audit --no-fund
COPY frontend/ ./frontend/
COPY shared/ ./shared/
RUN npm run build && test -s dist/index.html

FROM python:3.12-slim-bookworm AS runtime
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000
COPY backend/requirements.txt ./backend/
RUN python -m pip install --no-cache-dir -r backend/requirements.txt \
    && python -c "from zoneinfo import ZoneInfo; ZoneInfo('Asia/Ho_Chi_Minh')" \
    && install -d -m 700 -o 10001 -g 10001 /app/.data
COPY backend/__init__.py ./backend/
COPY backend/app/ ./backend/app/
COPY backend/migrations/ ./backend/migrations/
COPY shared/ ./shared/
COPY --from=frontend /app/dist/ ./dist/
USER 10001:10001
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.environ['PORT'] + '/health', timeout=3).close()"
CMD ["sh", "-c", "exec python -m uvicorn backend.app.main:app --host 0.0.0.0 --port \"$PORT\" --workers 1"]
