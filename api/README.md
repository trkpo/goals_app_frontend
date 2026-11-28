# API-контракт

`openapi.yaml` — снимок контракта из `trkpo/goals_app_backend` (ветка `main`).
Клиент генерируется командой `npm run api:generate` в `src/shared/api/schema.d.ts`.
Файл `schema.d.ts` коммитится, чтобы сборка не зависела от backend-репозитория.

При обновлении контракта:

1. скопировать актуальный `api/openapi.yaml` из backend;
2. выполнить `npm run api:generate`;
3. проверить `npm run check`.
