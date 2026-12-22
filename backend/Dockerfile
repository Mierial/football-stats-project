FROM python:3.13.5-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt 
COPY . /app/

RUN python manage.py collectstatic --noinput

ENV GUNICORN_CMD_ARGS="--workers=2 --bind=0.0.0.0:8000"

CMD ["gunicorn", "core.wsgi:application", "--bind", "0.0.0.0:8000"] 