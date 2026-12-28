# SportUA - сайт про футбол

Сайт для перегляду футбольної статистики турнірів та матчів, результатів і новин 

**[Відкрити демо](https://football.dychenko.dev/)**

![Головна сторінка сайту SportUA](assets/preview.png)

## Можливості
- Матчі всіх ліг із фільтром за датою, рахунки оновлюються щохвилини (із затримкою API)
- Турнірні таблиці, матчі та статистика кожної ліги
- Сторінка команди: огляд, склад, матчі, детальна статистика
- Голосування за результат, яке закривається після початку матчу
- Футбольні новини з пагінацією
- Реєстрація, вхід і профіль 

## Стек
- Python, Django, DRF
- Redis, Postgres, pytest
- Celery
- Docker, Caddy, Gunicorn 
- HTML, CSS
- JavaScript, React

## Як це працює
- **Збір даних.** Celery у фоні отримує матчі, таблиці, команди й новини та зберігає їх у PostgreSQL. Рахунки оновлюються щохвилини, новини кожні 15 хвилин.
- **Віддача даних.** Сайт не звертається до зовнішнього API під час запиту користувача: DRF читає дані з бази або з кешу Redis.
- **Кеш.** Після оновлення матчів і таблиць застарілий кеш скидається.
- **Помилки API.** Тимчасові (429, 5xx) задача повторює, решту фіксує як невдалі.
- **Користувачі.** Реєстрація та вхід через JWT, голосувати можуть лише авторизовані.

## Найскладніше: неповні дані із зовнішнього API

API не гарантує повних даних: у тренера може не бути імені чи прізвища,
а країни гравця може не бути в базі. 

- Ім'я тренера збирає окрема функція: ім'я + прізвище, інакше повне ім'я, інакше None.
- Країни гравців завантажуються одним запитом. Якщо країни немає, гравець зберігається без неї, і синхронізація команди не переривається.
- У тестах відповідь API замінена неповними або
неправильним даними, що дає змогу знаходити проблеми при роботі з цими даними

## Запуск локально

Потрібні Docker, Node.js і ключ із [football-data.org](https://www.football-data.org).

```bash
git clone https://github.com/Mierial/football-stats-project.git
cd football-stats-project
cp .env.example .env
```

Заповніть `.env`. Для локального запуску: `DEBUG=True`,
`ALLOWED_HOSTS=localhost,127.0.0.1`, `CORS_ALLOWED_ORIGINS=http://localhost:5173`.

```bash
docker compose -f compose.local.yaml up -d --build
docker compose -f compose.local.yaml exec web python manage.py migrate
docker compose -f compose.local.yaml exec web python manage.py shell
```

Перше завантаження даних. Між кроками зачекайте хвилину: ліміт API 10 запитів на хвилину.

```python
from api.services import sync_all_countries
from api.tasks import *

sync_all_countries()
sync_all_league_teams_task.delay()            # 1. турніри й команди
sync_tournaments_info_task.delay()            # 2. дати й тури
sync_all_leagues_data_task.delay()            # 3. матчі
sync_all_leagues_team_standings_task.delay()  # 4. таблиці
sync_news_task.delay()                        # 5. новини
```

Фронтенд, http://localhost:5173:

```bash
cd frontend
npm install
npm run dev
```

## Тести

```bash
docker compose -f compose.local.yaml exec web pytest
```

Football data provided by the Football-Data.org API