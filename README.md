🐳 Docker Compose Builder — веб‑конструктор

Инструмент для быстрой генерации `docker-compose.yml` и шаблонов `Dockerfile`. Работает локально (офлайн) на базе Vite с горячей перезагрузкой HMR.

📚 Содержание
- ✨ Особенности
- 🔧 Требования и установка
- 🚀 Запуск и сборка
- 🖱️ Как пользоваться (пошагово)
- 🔁 Соответствие полей UI → YAML
- 🧰 Пресеты сервисов
- 🫀 Healthcheck подробно
- 🎨 Темы (тёмная/светлая)
- 🧠 Подсказки и best‑practices
- 🐞 Устранение неполадок
- ❓ FAQ
- 🗺️ Roadmap

✨ Особенности
- 🧩 Несколько сервисов: режимы image или build (context + Dockerfile)
- 🔌 Порты, 🌿 переменные окружения, 📦 тома, 🔗 depends_on, 🌐 сети, ♻️ политики рестарта
- 🫀 Healthcheck: CMD / CMD‑SHELL, interval, timeout, retries, start_period, disable
- 🧰 Пресеты: Postgres, MySQL, Redis, MongoDB, RabbitMQ, Nginx
- 📝 Превью YAML в реальном времени, 📥 скачивание и 📋 копирование в один клик
- 🛠️ Шаблоны Dockerfile: Node.js, Python, Go, Java, Nginx
- 🌗 Темы: тёмная и светлая, с сохранением выбора

🔧 Требования и установка
1) Node.js 18+

2) Установка зависимостей
```bash
npm i
```

🚀 Запуск и сборка
- Dev‑режим (HMR):
```bash
npm run dev
```
Откройте ссылку из терминала (например, http://localhost:5173). Изменения применяются без перезагрузки страницы.

- Сборка production:
```bash
npm run build
```

- Предпросмотр сборки:
```bash
npm run preview
```

📁 Структура проекта
- `index.html` — точка входа Vite
- `src/main.jsx` — React‑приложение и логика сборки YAML
- `src/style.css` — стили и системные переменные темизации
- `package.json` — скрипты и зависимости
- `vite.config.ts` — конфигурация Vite

🖱️ Как пользоваться (пошагово)
1) Нажмите «Добавить сервис» (➕) и задайте имя (например, `app`).
2) Выберите режим:
   - Image — укажите образ (например, `nginx:alpine`).
   - Build — задайте `context` и (опционально) `Dockerfile`.
3) Настройте поля сервиса:
   - 🔌 Порты: формат `HOST:CONTAINER[/proto]` (пример: `8080:80`).
   - 🌿 Env: пары `KEY=VALUE` (в UI вводятся как два поля KEY/ VALUE).
   - 📦 Тома: `host:container[:mode]` (пример: `./data:/var/lib/app:rw`).
   - 🔗 Depends_on: галочками выберите сервисы‑зависимости.
   - 🌐 Сети сервиса: перечислите через запятую.
   - ♻️ Restart: `no`, `always`, `on-failure`, `unless-stopped`.
   - ⌨️ Command: команда запуска контейнера.
4) Настройте 🫀 Healthcheck (по желанию): тип CMD/CMD‑SHELL, интервал, таймаут, ретраи, start_period, отключение.
5) При необходимости откройте блок 🛠️ Dockerfile: выберите шаблон и скачайте файл.
6) В правой панели просмотрите 📝 YAML. Используйте 📋 «Копировать YAML» или 📥 «Скачать compose.yml».
7) Переключайте 🌗 тему (тёмная/светлая) в шапке.

🔁 Соответствие полей UI → YAML
- Имя сервиса → `services.<name>`
- Режим image → `services.<name>.image`
- Режим build → `services.<name>.build.context` и `build.dockerfile`
- Container name → `services.<name>.container_name`
- Command → `services.<name>.command` (строка)
- Restart → `services.<name>.restart`
- Порты → `services.<name>.ports` (список строк)
- Env → `services.<name>.environment` (map `KEY: VALUE`)
- Тома → `services.<name>.volumes` (список строк)
- Depends_on → `services.<name>.depends_on` (список имён)
- Сети сервиса → `services.<name>.networks` (список)
- Сети проекта → `networks` (map из имён в объекты)
- Версия Compose → `version` (можно опустить)

🫀 Healthcheck подробно
- Тип теста:
  - CMD‑SHELL → `test: ['CMD-SHELL', '<команда>']`
  - CMD → `test: ['CMD', '<arg1>', '<arg2>', ...]` (в UI ввод — одна строка; парсинг по пробелам)
- Дополнительные поля: `interval`, `timeout`, `retries`, `start_period`, `disable`
- Если выбран `disable = true`, ключ `test` опускается и генерируется `disable: true`

🧰 Пресеты сервисов
- Postgres (`postgres:16-alpine`) — порт `5432`, базовые переменные и том данных
- MySQL (`mysql:8`) — порт `3306`, root и demo‑пользователь
- Redis (`redis:7-alpine`) — порт `6379`
- MongoDB (`mongo:7`) — порт `27017`, том данных
- RabbitMQ (`rabbitmq:3-management`) — порты `5672`, `15672`
- Nginx (`nginx:alpine`) — порт `8080:80`

🎨 Темы (тёмная/светлая)
- Переключатель в шапке сохраняет выбор в `localStorage`
- Стили основаны на CSS‑переменных: легко настраивать или расширять палитру

🧠 Подсказки и best‑practices
- 🧾 Поле `version` можно опустить — современные версии Compose это допускают
- 🪟 Windows‑пути для томов: `C:\\path\\to\\dir:/container/path`
- 🔤 YAML‑кавычки: строки с пробелами/двоеточиями автоматически экранируются одинарными кавычками
- 🧪 Для сложных healthcheck‑команд используйте CMD‑SHELL и пишите полную строку

🐞 Устранение неполадок
- Node < 18 — обновите Node.js (LTS 18/20)
- Порт 5173 занят — запустите `npm run dev -- --port 5174` или закройте занятый процесс
- Кнопка «Копировать YAML» не работает — убедитесь, что страница открыта из локального сервера (`dev`/`preview`) и клик выполнен пользователем
- Неверные пути томов в Windows — используйте абсолютные пути или корректный формат `C:\\...:/container`

❓ FAQ
- Можно ли удалить `version`? — Да, оставьте поле пустым в настройках проекта
- Поддерживается ли `depends_on.condition`? — Пока нет, планируется расширение (service_healthy)
- Можно ли импортировать/экспортировать конфигурацию проекта? — В планах (JSON + auto‑save)
- Почему команда healthcheck CMD разбивается по пробелам? — Упрощение UI; для точного контроля используйте CMD‑SHELL

🗺️ Roadmap
- ⏬ Импорт/экспорт проекта (JSON) и авто‑сохранение в `localStorage`
- 🧱 Именованные volumes/networks с драйверами и опциями
- 🧩 Deploy/profiles (replicas, resources, restart_policy)
- 🪪 Поддержка `.env` и подстановка переменных
- 🧰 Больше пресетов (Traefik, MinIO, Keycloak, ELK)

🧪 Мини‑пример результата
```yaml
version: '3.9'
services:
  app:
    image: 'nginx:alpine'
    ports:
      - '8080:80'
    environment:
      NODE_ENV: 'production'
    healthcheck:
      test: ['CMD-SHELL', 'curl -f http://localhost:80 || exit 1']
      interval: '30s'
      timeout: '5s'
      retries: 3
networks:
  frontend: {}
```

🔧 Скрипты npm
- `npm run dev` — запуск в dev‑режиме с HMR
- `npm run build` — продакшн‑сборка
- `npm run preview` — локальный предпросмотр сборки

