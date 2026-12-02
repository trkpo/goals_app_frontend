# Goals App Frontend

SPA для приложения «Цели и рефлексия». Задача #1 — каркас приложения, API-клиент, авторизация, базовые формы и локальные моки.

Макеты и UI-kit: [`docs/design/index.html`](docs/design/index.html), [`docs/design/ui-kit.html`](docs/design/ui-kit.html).

## Стек

- React 19, TypeScript, Vite
- React Router
- TanStack Query
- `openapi-fetch` и `openapi-typescript`
- React Hook Form и Zod
- Vitest и React Testing Library
- MSW для локальных моков и тестов
- ESLint и Prettier

Требуется Node.js 22.18 или новее.

## Установка

```bash
npm ci
```

## Запуск

### С реальным backend

```bash
npm run dev
```

Vite проксирует `/api` на `http://localhost:8080`. При необходимости адрес меняется через `VITE_API_PROXY_TARGET`.

Для локального backend:

```bash
cd ../goals_app_backend
docker compose up -d db
./gradlew bootRun
```

Проверка backend: `curl localhost:8080/actuator/health`.

Seed-пользователи dev-профиля: `alice@example.com`, `bob@example.com`, `carol@example.com`; пароль — `Password1`.

### С локальными моками

```bash
npm run dev:mock
```

В этом режиме MSW перехватывает запросы к API. Backend не нужен. По умолчанию mock-сессия уже авторизована пользователем `user@example.com`.

Тестовые данные:

- вход: `user@example.com` / `Secret123`;
- занятый e-mail при регистрации: `user@example.com` или `taken@example.com`;
- код подтверждения e-mail, код восстановления пароля и смена e-mail в профиле: `123456`;
- после смены пароля в восстановлении вход выполняется с новым паролем;
- текущий пароль профиля: `Secret123`, после смены в профиле действует новый;
- удаление аккаунта в mock-режиме очищает сессию и возвращает на экран входа;
- при смене e-mail до подтверждения отображается старый адрес;
- в mock-режиме доступен список из 8 целей в разных статусах: работают фильтры, сортировка и подгрузка;
- создание и редактирование целей в mock-режиме сохраняются в памяти до перезагрузки;
- завершение цели, подведение итога и публикация в ленту работают в mock-режиме;
- публичный профиль доступен по `/users/:userId`, e-mail в нём не показывается;
- лента публикаций в mock-режиме содержит публикации других авторов, реакции и управление своими публикациями;
- напоминания, настройка интервала и e-mail-дублирование работают в mock-режиме;
- для проверки неверного пароля используйте любой другой пароль.

В правом нижнем углу появляется панель `Mock API`:

- «Истёк access» — следующий запрос получает 401, клиент обновляет токен и повторяет запрос;
- «Истёк сеанс» — refresh завершается ошибкой, открывается диалог «Сеанс завершён»;
- «Сбросить» — сбрасывает mock-состояние и перезагружает страницу.

### Сценарии моков

Сценарий задаётся переменной `VITE_MOCK_SCENARIO` или параметром `?mockScenario=`.

| Сценарий          | Поведение                                             |
| ----------------- | ----------------------------------------------------- |
| `default`         | Успешные refresh и получение пользователя             |
| `expired-session` | Refresh возвращает 401                                |
| `network-error`   | Сетевой сбой                                          |
| `server-error`    | 500 INTERNAL_ERROR                                    |
| `expired-access`  | Зарезервирован для ручной проверки через панель моков |

### С Prism

Для проверки сырого контракта можно запустить Prism из backend-репозитория:

```bash
cd ../goals_app_backend/api
npm ci
npm run mock
```

Затем указать frontend на `http://localhost:4010` через `VITE_API_URL`.

## Скрипты

| Команда                | Назначение                                     |
| ---------------------- | ---------------------------------------------- |
| `npm run dev`          | Dev-сервер с proxy на backend                  |
| `npm run dev:mock`     | Dev-сервер с MSW                               |
| `npm run build`        | Typecheck и production-сборка                  |
| `npm run preview`      | Просмотр production-сборки                     |
| `npm run lint`         | ESLint                                         |
| `npm run lint:fix`     | ESLint с автоисправлением                      |
| `npm run format`       | Prettier                                       |
| `npm run format:check` | Проверка форматирования                        |
| `npm run typecheck`    | TypeScript                                     |
| `npm run test`         | Vitest в watch-режиме                          |
| `npm run test:run`     | Vitest один раз                                |
| `npm run check`        | Typecheck, lint, format и тесты                |
| `npm run api:generate` | Генерация клиента из OpenAPI                   |
| `npm run api:check`    | Проверка актуальности сгенерированного клиента |

## API-клиент

Контракт лежит в `api/openapi.yaml`, типы — в `src/shared/api/schema.d.ts`.
После обновления контракта:

```bash
npm run api:generate
npm run check
```

Клиент использует `credentials: "include"` и автоматически повторяет запрос после 401, если refresh прошёл успешно. Параллельные 401 используют один refresh.

## Авторизация

- Access-токен хранится только в памяти.
- Refresh-токен находится в HttpOnly cookie на backend.
- При старте приложение вызывает `POST /api/v1/identity/auth/refresh`.
- Если refresh успешен, загружается `GET /api/v1/identity/users/me`.
- Если refresh вернул `401`, пользователь считается анонимным.
- Если refresh завершился сетевой ошибкой, `429` или `5xx`, сессия не завершается: показывается экран с повторной попыткой.
- Если сеанс истёк во время работы, открывается диалог повторного входа.

В mock-режиме HttpOnly cookie не эмулируется: сессия хранится в памяти MSW и сбрасывается при перезагрузке. Это ограничение касается только локальной разработки.

## Маршруты

| Путь             | Доступ                |
| ---------------- | --------------------- |
| `/`              | Редирект на `/goals`  |
| `/login`         | Только гость          |
| `/register`      | Только гость          |
| `/verify-email`  | Только гость          |
| `/recovery`      | Только гость          |
| `/feed`          | Публичный             |
| `/goals`         | Только авторизованный |
| `/goals/new`     | Только авторизованный |
| `/goals/:goalId` | Только авторизованный |
| `/profile`       | Только авторизованный |
| `/users/:userId` | Только авторизованный |
| `/reminders`     | Только авторизованный |

Экраны входа и регистрации реализованы в задаче #3, подтверждение e-mail — в #4, восстановление пароля — в #5, профиль — в #6, смена e-mail — в #7, список целей — в #15, редактор цели — в #16, карточка цели — в #17, публичный профиль — в #18, лента — в #19, напоминания — в #20. Все экраны из макетов реализованы.

## Структура

```text
src/
  app/          провайдеры, роутер, layouts, guards
  features/     доменные модули, сейчас auth
  pages/        страницы и заглушки
  shared/       API, формы, React-компоненты, конфигурация, моки
  test/         настройка Vitest и MSW
```

## React-кит

Переиспользуемые компоненты лежат в `src/shared/components`. Общий barrel-файл — `src/shared/components/index.ts`.

- Формы: `Input`, `PasswordInput`, `Textarea`, `Select`, `Checkbox`, `Switch`, `CodeInput`, `FormField`, `FormError`.
- Действия: `Button`, `IconButton`, `Chip`.
- Отображение: `Badge`, `Avatar`, `AvatarPicker`, `Card`, `Block`, `EmptyState`, `StatGrid`, `SettingsRow`.
- Обратная связь: `Toast`, `Banner`, `Dialog`, `Spinner`, `PageLoader`.
- Навигация и layout: `Tabs`, `Toolbar`, `Stack`, `Row`.

## Проверки

```bash
npm run check
npm run build
```

CI workflow: `.github/workflows/frontend.yml`.
