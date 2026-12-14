# Webi Todo

Tablero de tareas estilo kanban con tres columnas (**To Do**, **In progress** y **Done**). Cada tarea tiene título, descripción, responsable y fecha de vencimiento opcional, y se puede crear, editar, eliminar y **arrastrar** entre columnas o a una posición concreta dentro de una columna. El acceso es con usuario y contraseña mediante Amazon Cognito.

Es un proyecto de **demostración con fines didácticos** (parte de un curso sobre desarrollo asistido por IA), no una aplicación lista para producción.

## Funcionalidades

- **Inicio de sesión** con el Hosted UI de Amazon Cognito (flujo OAuth2 Authorization Code + PKCE). La sesión se guarda en el navegador y se renueva con el refresh token; el cierre de sesión también la cierra en Cognito.
- **Tablero** con las tareas agrupadas por estado y cargadas desde el backend.
- **CRUD de tareas**: crear desde el botón "+" de cada columna, editar y eliminar.
- **Drag & drop** entre columnas y dentro de una columna, soltando al inicio, al final o entre dos tarjetas. El orden se conserva y se guarda.
- **Actualización optimista**: la tarjeta queda en su nuevo lugar al soltarla y se marca como "actualizando" hasta que el backend confirma; si el guardado falla, el tablero vuelve al estado real.
- **API protegida**: el backend valida el access token de Cognito en cada petición.

## Tecnologías

| Parte | Stack |
|-------|-------|
| Frontend | React, TypeScript, Vite, Tailwind CSS, MobX, `@hello-pangea/dnd` |
| Backend | Node.js, Express, TypeScript, Mongoose |
| Base de datos | MongoDB (en Docker) |
| Identidad | Amazon Cognito (OpenID Connect) |

## Estructura

```
.
├── frontend/   SPA React + Vite + TypeScript
└── backend/    Microservicio Express + TypeScript (y docker-compose de MongoDB)
```

Cada carpeta tiene su propio `README.md` y su `.env.example`.

## Requisitos previos

- [Node.js](https://nodejs.org/) y npm.
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) encendido, para MongoDB.
- Un **User Pool de Amazon Cognito ya creado** y configurado, con:
  - un dominio de Hosted UI;
  - un app client público (sin secreto) con el flujo Authorization Code y los scopes `openid email profile`;
  - las URLs de callback y de logout de la aplicación;
  - usuarios precreados (la aplicación no ofrece registro).

## Puesta en marcha

### 1. Backend

```bash
cd backend
cp .env.example .env     # completa COGNITO_USER_POOL_ID y COGNITO_CLIENT_ID
npm install
npm run db:up            # levanta MongoDB con Docker
npm run dev              # http://localhost:3000
```

Comprueba que responde: `GET http://localhost:3000/api/health` devuelve `200` si hay acceso a la base de datos.

### 2. Frontend

```bash
cd frontend
cp .env.example .env     # completa los valores VITE_COGNITO_*
npm install
npm run dev              # http://localhost:5173
```

Las peticiones a `/api` pasan por el proxy de Vite hacia el backend, así que no hace falta configurar CORS.

Abre la URL del frontend e inicia sesión con uno de los usuarios de tu User Pool.

## Variables de entorno

**`backend/.env`**: `PORT`, `MONGODB_URI` y los datos del servicio de MongoDB, además de `COGNITO_USER_POOL_ID` y `COGNITO_CLIENT_ID`. Todos tienen valores de ejemplo en `backend/.env.example`.

**`frontend/.env`**: `VITE_COGNITO_REGION`, `VITE_COGNITO_DOMAIN`, `VITE_COGNITO_CLIENT_ID`, `VITE_COGNITO_REDIRECT_URI`, `VITE_COGNITO_LOGOUT_URI`, `VITE_COGNITO_SCOPES` y `VITE_TOKEN_REFRESH_MARGIN_SECONDS`.

Los archivos `.env` no se versionan. Los valores de ejemplo del repositorio son solo para el curso; no los uses tal cual en un entorno real.

## API

Todas las rutas de tareas exigen `Authorization: Bearer <access token>`.

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/health` | Estado del servicio y de la base de datos (público) |
| `GET` | `/api/tasks` | Tareas agrupadas por columna y ordenadas |
| `POST` | `/api/tasks` | Crea una tarea al final de su columna |
| `PUT` | `/api/tasks/:id` | Edita una tarea |
| `PUT` | `/api/tasks/:id/position` | Mueve una tarea a una posición de una columna y recalcula el orden |
| `DELETE` | `/api/tasks/:id` | Elimina una tarea |

El detalle de cada ruta está en [`backend/README.md`](backend/README.md).

## Alcance

El sistema tiene un único espacio de trabajo compartido: todos los usuarios autenticados ven el mismo tablero. No hay base de datos de usuarios propia (la identidad es de Cognito), ni automatización del despliegue.
