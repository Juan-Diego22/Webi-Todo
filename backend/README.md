# Backend

Microservicio Express + TypeScript con MongoDB (Mongoose).

## Puesta en marcha

1. Copia `.env.example` como `.env` (el backend lo carga con `--env-file`).
2. Levanta MongoDB: `npm run db:up` (requiere Docker Desktop encendido).
3. Arranca el backend: `npm run dev`.
4. Comprueba `GET http://localhost:3000/api/health`: `200` con `database: "up"` si hay acceso a la base, `503` si no.

## Scripts

- `npm run dev` — arranca con recarga automática (puerto 3000 por defecto, configurable con `PORT`)
- `npm run build` — compila a `dist/`
- `npm start` — ejecuta lo compilado
- `npm run db:up | db:down | db:stop | db:start | db:restart | db:status | db:logs | db:shell` — gestionan el servicio de MongoDB
- `npm run db:reset` — elimina el servicio **y su volumen** (borra los datos)
