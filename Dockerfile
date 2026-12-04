# syntax=docker/dockerfile:1
# Образ бэкенда studyflow. Сборка: docker build -t studyflow-api:1.0.0 .

# --- стадия 1: ставим зависимости отдельно от кода, чтобы слой кэшировался ---
FROM python:3.12-slim AS builder
WORKDIR /app
COPY requirements.txt .
# компилятор не нужен: у всех зависимостей есть готовые колёса (wheels).
# secret ca — необязательный сертификат корпоративного или университетского прокси:
#   docker build --secret id=ca,src=путь/к/ca.crt ...   (без него всё работает как обычно)
RUN --mount=type=secret,id=ca \
    if [ -s /run/secrets/ca ]; then export PIP_CERT=/run/secrets/ca; fi; \
    pip install --no-cache-dir --prefix=/install -r requirements.txt

# --- стадия 2: только то, что нужно для запуска ---
FROM python:3.12-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    APP_ENV=production \
    DATABASE_URL=sqlite:////data/studyflow.db
WORKDIR /app
COPY --from=builder /install /usr/local
# только код бэкенда: ни тестов, ни документации, ни фронтенда в образе нет
COPY backend ./backend
RUN rm -rf backend/tests \
    && useradd --create-home --uid 1000 app \
    && mkdir /data && chown app:app /data
USER app
VOLUME ["/data"]
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/health')"
# access-лог uvicorn выключен: строку на каждый запрос пишет наш middleware (с request_id)
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log"]
