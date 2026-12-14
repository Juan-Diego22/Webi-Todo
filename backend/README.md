# Backend

Microservicio Express + TypeScript con MongoDB (Mongoose).

## Puesta en marcha

1. Copia `.env.example` como `.env` (el backend lo carga con `--env-file`).
2. Levanta MongoDB: `npm run db:up` (requiere Docker Desktop encendido).
3. Arranca el backend: `npm run dev`.
4. Comprueba `GET http://localhost:3000/api/health`: `200` con `database: "up"` si hay acceso a la base, `503` si no.

## Autenticación

Las rutas protegidas exigen un **access token** de Cognito en `Authorization: Bearer <token>` (middleware `requireAuth` en `src/auth.ts`). Variables necesarias: `COGNITO_USER_POOL_ID` y `COGNITO_CLIENT_ID` (públicas; ver `.env.example`). `/api/health` es público.

## Rutas

Cada recurso tiene su router en `src/routes/`, montado en `src/index.ts`:

- `GET /api/health` — público; `200` si hay acceso a la base, `503` si no.
- `GET /api/tasks` — protegido. Devuelve todas las tareas agrupadas por columna y ordenadas por `order`: `{ "todo": [...], "in-progress": [...], "done": [...] }` (las tres claves siempre están, aunque vacías).
- `PUT /api/tasks/:id` — protegido. Edita la tarea con ese `_id` de Mongo; `:id` es el `id` que devuelve la API. Mismo cuerpo que el `POST` (`title` y `status` obligatorios; los opcionales que no se envíen quedan vacíos). Si cambia `status`, la tarea pasa al final de la nueva columna. Responde `200` con la tarea, `400` si los datos no son válidos, `404` si no existe.
- `PUT /api/tasks/:id/position` — protegido. Coloca la tarea en una posición de una columna. Cuerpo: `status` (`todo`, `in-progress`, `done`) e `index` (entero ≥ 0; `0` = al inicio, un valor mayor que el tamaño de la columna equivale a "al final"). Reinserta la tarea y recalcula `order` como 0..n-1 en la columna destino; si cambió de columna, también recompacta la de origen. Responde `204` sin cuerpo, `400` si los datos no son válidos, `404` si no existe.
- `DELETE /api/tasks/:id` — protegido. Elimina la tarea con ese `id`. Responde `204` sin cuerpo, o `404` si no existe.
- `POST /api/tasks` — protegido. Crea una tarea al final de su columna (`order` = máximo de la columna + 1; `0` si está vacía). Cuerpo: `title` y `status` (`todo`, `in-progress`, `done`) obligatorios; `description`, `assignee` y `dueDate` (`YYYY-MM-DD`) opcionales. Responde `201` con la tarea, `400` si los datos no son válidos, `401` sin token válido.

## Scripts

- `npm run dev` — arranca con recarga automática (puerto 3000 por defecto, configurable con `PORT`)
- `npm run build` — compila a `dist/`
- `npm start` — ejecuta lo compilado
- `npm run db:up | db:down | db:stop | db:start | db:restart | db:status | db:logs | db:shell` — gestionan el servicio de MongoDB
- `npm run db:reset` — elimina el servicio **y su volumen** (borra los datos)
