# Сайт МВД РМРП

Официальный портал ролевого проекта **RMRP** — «Министерство внутренних дел РМРП».
Работает на **Cloudflare Workers** с базой **Cloudflare D1**. Фронтенд — обычные
HTML/CSS/JS без сборщиков. R2 не требуется: фотографии хранятся как ссылки или
Base64-строки в D1.

## О проекте

Сайт оформлен как «официальный цифровой штаб ведомства»: строгая тёмно-синяя
шапка и подвал, светлая рабочая поверхность, золотые акценты. Палитра —
`#0B1E36` (navy), `#1E3A5F` (steel), белый/светло-серый, `#C9A24B` (gold).
Шрифты — Inter (текст) и Manrope (заголовки) с поддержкой кириллицы, подключены
через Google Fonts.

Все материалы относятся к игровому процессу GTA 5 RP (сервер RMRP) и не
являются реальными государственными документами.

## Что реализовано

### Публичная часть

| Страница | Назначение |
| --- | --- |
| `index.html` | Главная: hero, направления службы, быстрые ссылки, 3 последние новости |
| `o-ministerstve.html` | Задачи, принципы, устав, фотографии и история ведомства |
| `sostav.html` | Руководство и состав из D1, сортировка по `display_order`, фильтры |
| `novosti.html` | Лента новостей с фильтром по категориям и поиском (`?q=`) |
| `novost.html?id=…` | Полная новость с изображением и метаданными |
| `documents.html` | Документы, сгруппированные по категориям |
| `obrashcheniya.html` | Форма обращения граждан |
| `trudoustroystvo.html` | Вакансии и форма заявки |
| `vhod.html`, `registraciya.html` | Вход и регистрация (split-макет с фото) |
| `akkaunt.html` | Личный кабинет: профиль, аватар, пароль, свои обращения и заявки |
| `administraciya.html` | Панель управления (роли `admin` и `editor`) |

Общие элементы — шапка, подвал, навигация, поиск, хлебные крошки, уведомления
и модальные окна — собираются в `js/main.js`. Активная ссылка навигации
подсвечивается автоматически, мобильное меню и поиск работают с клавиатуры.

### Дизайн и доступность

- CSS-переменные для цветов, теней, радиусов и отступов (`css/style.css`).
- Кнопки, карточки, бейджи, поля, навигация, подвал, модальные окна,
  скелетоны и уведомления.
- Лёгкие анимации на CSS и `IntersectionObserver`: hero-reveal, появление
  блоков, hover/focus-состояния.
- При `prefers-reduced-motion: reduce` анимации отключаются.
- `focus-visible`, `aria`-атрибуты, skip-link, семантические ориентиры,
  контраст уровня WCAG AA.

### Панель управления

- **Новости** — создание, редактирование, удаление, категория, черновик/публикация.
- **Состав** — добавление, редактирование, удаление, фото по URL/Base64,
  изменение порядка кнопками ↑ ↓ и Drag-and-Drop. Порядок сохраняется в `display_order`.
- **Документы** — CRUD, категория, ссылка на файл.
- **Обращения** — просмотр, смена статуса, ответ, удаление.
- **Заявки** — просмотр заявок на трудоустройство, статус и комментарий.
- **Вакансии** — CRUD, открытие/закрытие.
- **Пользователи** — только для `admin`: роли, статусы, состояние, удаление.

Любая форма в админке отправляется через `fetch()` с `event.preventDefault()`,
обрабатывает ошибки через `try/catch` и показывает уведомление **«Успешно сохранено!»**
без перезагрузки страницы.

## Локальный запуск

Нужны Node.js 18+ и аккаунт Cloudflare (для `wrangler`).

```powershell
npm install
npx wrangler d1 execute mkfo --local --file=./migrations/0001_init.sql
npx wrangler d1 execute mkfo --local --file=./migrations/0002_avatar_d1.sql
npx wrangler d1 execute mkfo --local --file=./migrations/0003_content.sql
npx wrangler d1 execute mkfo --local --file=./migrations/0004_seed.sql
npx wrangler dev
```

Сайт: <http://localhost:8787>.

Первый зарегистрированный аккаунт автоматически получает роль `admin`.
Роль `editor` может управлять всем контентом, но не пользователями.

### Деплой на Cloudflare

```powershell
npx wrangler d1 execute mkfo --remote --file=./migrations/0003_content.sql
npx wrangler d1 execute mkfo --remote --file=./migrations/0004_seed.sql
npx wrangler login
npx wrangler secret put DISCORD_CLIENT_SECRET   # необязательно, для Discord OAuth2
npx wrangler deploy
```

`wrangler.toml` уже содержит `database_id` D1 и `APP_URL`. Если база создаётся
заново, выполните все четыре миграции по порядку.

> Повторный запуск `0003_content.sql` безопасен (`IF NOT EXISTS`).
> `0004_seed.sql` использует UPSERT (`ON CONFLICT(id) DO UPDATE`): повторный запуск
> обновляет демонстрационные записи, не создавая дубликатов.
> `0002_avatar_d1.sql` добавляет колонки и на уже мигрированной базе повторно не нужен.

## Изображения без R2

Фото состава и новостей принимаются двумя способами:

1. **Ссылка** — `https://…`, `/img/photo.png` или `img/photo.png`.
2. **Base64** — в форме есть кнопка «Загрузить файл». Браузер уменьшает изображение
   до 900 px, сжимает в JPEG и подставляет `data:image/jpeg;base64,…` в поле.

Серверная проверка: до 700 000 символов Base64 (~500 КБ исходника), только
`png/jpeg/webp/gif`, MIME определяется по префиксу. Это укладывается в лимиты D1.

Для документов принимается ссылка на файл (внутренняя или внешняя).

## Схема БД

Основные таблицы (`migrations/`):

- `users` — аккаунты, PBKDF2-хеш пароля, роль, статус, состояние, аватар, Discord.
- `sessions` — серверные сессии (токен хранится в HttpOnly-cookie).
- `staff` — состав: ФИО, звание, должность, подразделение, фото, `display_order`.
- `news` — новости: заголовок, текст, категория, изображение, `status` (`draft`/`published`).
- `appeals` — обращения: автор, контакты, тема, текст, статус, ответ.
- `documents` — документы: название, ссылка, категория.
- `vacancies` — вакансии.
- `applications` — заявки на трудоустройство.

Все значения передаются в D1 через `prepare(...).bind(...)` — конкатенации
пользовательских данных в SQL нет.

## API

### Публичные

| Метод и путь | Назначение |
| --- | --- |
| `GET /api/news?limit=&category=&q=` | Опубликованные новости |
| `GET /api/news/:id` | Одна новость |
| `GET /api/staff` | Состав по `display_order` |
| `GET /api/documents` | Документы |
| `GET /api/vacancies` | Открытые вакансии |
| `POST /api/appeals` | Отправить обращение |
| `POST /api/applications` | Отправить заявку |
| `GET /api/me/appeals` | Свои обращения (вход) |
| `GET /api/me/applications` | Свои заявки (вход) |
| `POST /api/auth/register`, `/login`, `/logout` | Авторизация |
| `GET/PATCH /api/me`, `POST /api/me/password` | Профиль |
| `POST/DELETE /api/me/avatar` | Аватар |
| `GET /api/avatar/:id` | Аватар пользователя |

### Админ-панель (`admin` / `editor`)

| Метод и путь | Назначение |
| --- | --- |
| `GET /api/admin/stats` | Сводка |
| `GET/POST /api/admin/staff` | Список / создание |
| `PATCH/DELETE /api/admin/staff/:id` | Изменение / удаление |
| `POST /api/admin/staff/reorder` | Порядок: `{ "ids": ["…"] }` |
| `GET/POST /api/admin/news` | Список / создание |
| `PATCH/DELETE /api/admin/news/:id` | Изменение / удаление |
| `GET/POST /api/admin/documents` | Документы |
| `PATCH/DELETE /api/admin/documents/:id` | Изменение / удаление |
| `GET/PATCH/DELETE /api/admin/appeals/:id` | Обращения |
| `GET/PATCH/DELETE /api/admin/applications/:id` | Заявки |
| `GET/POST /api/admin/vacancies` | Вакансии |
| `PATCH/DELETE /api/admin/vacancies/:id` | Изменение / удаление |
| `GET /api/users`, `PATCH/DELETE /api/users/:id` | Пользователи (только `admin`) |

## Структура файлов

| Путь | Назначение |
| --- | --- |
| `worker/index.js` | Роутинг страниц, проверка доступа, UTF-8 для документов, подстановка `__SITE_URL__` |
| `worker/api.js` | REST-роутинг |
| `worker/content.js` | Контент, CRUD, сортировка состава |
| `worker/auth.js` | Пароли PBKDF2, сессии, роли, проверки |
| `worker/discord.js` | Discord OAuth2 |
| `css/style.css` | Дизайн-система: navy `#0B1E36`, steel `#1E3A5F`, gold `#C9A24B` |
| `js/main.js` | Шапка, подвал, навигация, поиск, крошки, API-клиент, модальные окна |
| `js/admin.js` | Панель управления |
| `js/account.js` | Личный кабинет |
| `js/news.js`, `js/staff.js`, `js/documents.js`, `js/jobs.js`, `js/appeals.js` | Страницы |
| `migrations/*.sql` | Схема и демо-данные D1 |
| `docs/*.txt` | Демонстрационные документы (отдаются с `charset=utf-8`) |
| `img/*` | Локальные изображения (WebP/AVIF), favicon и OG-обложка |

## Безопасность и качество

- Пароли — PBKDF2-SHA256, 100 000 итераций, случайная соль.
- Сессия — случайный токен, в D1 хранится только SHA-256 хеш; cookie `HttpOnly`,
  `SameSite=Lax`, `Secure` на HTTPS.
- Все изменяющие API-запросы проверяют `Origin`.
- Весь пользовательский текст экранируется на клиенте (`Site.esc`), новости
  выводятся как безопасные абзацы (`Site.textHtml`).
- Ссылки на изображения и файлы валидируются по белому списку схем.
- CSP в Worker разрешает только Google Fonts и собственные ресурсы.
- Самопроверка чек-листа:
  1. SQL — только параметризованные запросы `.bind()`.
  2. Формы админки — `preventDefault`, `fetch`, `try/catch`, уведомление.
  3. Порядок состава — `POST /api/admin/staff/reorder` обновляет `display_order`,
     публичная страница сортируется по этому полю.
  4. Все файлы в UTF-8 без BOM; HTML содержит `<meta charset="utf-8">`, документы `.txt`
     отдаются Worker-ом с `text/plain; charset=utf-8`.
"# MVD-KUTUZA" 
