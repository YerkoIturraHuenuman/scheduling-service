# scheduling-service

| | Dev | Contenedor |
|---|---|---|
| Puerto | 3001 | 4102 |
| Base | PostgreSQL en `localhost:5432` | |

## Cómo ejecutarlo

Requisitos: Node 24, pnpm y Docker.

**Primera vez.** Crea `.env`, levanta Postgres, aplica las migraciones y carga los datos:

```bash
pnpm install
pnpm bootstrap
```

**Desde la segunda vez.** Levanta Postgres y arranca en modo watch:

```bash
pnpm dev
```

## Scripts disponibles

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Postgres + `nest start --watch` |
| `pnpm build` / `pnpm start` | Compila a `dist/` y lo ejecuta |
| `pnpm lint` | Revisa tipos (`tsc --noEmit`) |
| `pnpm test` | Pruebas unitarias con cobertura (mínimo 80 %) |
| `pnpm test:e2e` | Pruebas e2e contra Postgres real |
| `pnpm migration:run` / `migration:status` | Aplica / consulta migraciones (`prisma migrate deploy`) |
| `pnpm migration:create` | Crea una migración vacía para editarla |
| `pnpm seed` | Carga catálogos, agenda, lista de espera e historial desde `data/`. Las citas canceladas con 60 minutos o más de margen respecto a la fecha de referencia quedan como cupos liberados |
| `pnpm db:up` | Solo levanta Postgres |
| `pnpm db:reset:local` | Borra la base y vuelve a cargar los datos, desde el código fuente |
| `pnpm db:reset` | Lo mismo, con el código compilado; es el que corre el despliegue |

## Ejecutar con Docker

Alternativa a `pnpm dev`: la API y Postgres corren en contenedores, sin usar Node local. La API queda en el puerto 4102.

1. Carga los datos iniciales:

```bash
docker compose --profile seed run --rm seed
```

2. Levanta la API:

```bash
docker compose --profile app up --build
```

## Variables de entorno

Se validan al arrancar (`.env.example` trae todas).

| Variable | Para qué |
|---|---|
| `PORT`, `NODE_ENV`, `LOG_LEVEL` | servidor y nivel de logs |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_POOL_MAX`, `DB_SSL` | conexión a Postgres |
| `CORS_ORIGINS` | orígenes permitidos, separados por coma |
| `JWT_PUBLIC_KEY`, `JWT_PUBLIC_KEY_PREVIOUS` | verificación del token del BFF; la segunda sirve mientras se rota la clave |
| `REFERENCE_NOW` | reloj simulado; vacío usa la hora real de America/Santiago |
| `SEED_STAFF_CODES` | códigos de personal del seed (en desarrollo hay valores por defecto) |
| `SWAGGER_ENABLED` | publica `/docs` |

`JWT_PUBLIC_KEY` la escribe `pnpm keys` desde `scheduling-bff`.

## API

Prefijo `/api/v1`. Todas las rutas, salvo `/health/live` y `/health/ready`, piden `Authorization: Bearer` con el token que firma el BFF. Quién actúa y su rol salen del token; el panel exige rol `manager`.

| Historia | Ruta | Reglas |
|---|---|---|
| H1 Agenda del día | `GET /schedule?date&centerId` | R6, R7 |
| H2 Llegó, no asistió, canceló | `PATCH /appointments/:id/status` | R1, R2 |
| H3 A quién ofrecer un cupo | `GET /slots`, `GET /slots/:id/candidates` | R2, R3, R4 |
| H4 Respuesta y siguiente persona | `POST /slots/:id/offers`, `POST /offers/:id/response` | R5 |
| H5 Panel de jefatura | `GET /dashboard/summary`, `/dashboard/lost`, `/dashboard/offers` | R2, R5 |
| Acceso del personal | `GET /users`, `POST /users/verify-access-code` | |

## Dónde está cada regla

| Regla | Dónde |
|---|---|
| R1 estados | `schedule/domain/rules/appointmentStatus.rules.ts` y `appointment.rules.ts` |
| R2 cupo liberado (≥ 60 min) | `schedule/domain/rules/slot.rules.ts` |
| R3 orden de la lista | `waitlist/domain/rules/waitlist.rules.ts` y el índice `order_waitlist_idx` |
| R4 sin choque de horario | `WaitlistRepository` |
| R5 ofertas | `offers/domain/rules/` y los triggers de la migración de ofertas |
| R6 un box, una cita por hora | restricción `EXCLUDE USING gist` `room_appointments_no_overlap` |
| R7 riesgo de inasistencia | `schedule/domain/rules/noShowRisk.rules.ts` |

## Estructura

```
src/
  schedule/ waitlist/ offers/ dashboard/ catalogs/ users/   un módulo por área
    domain/           entities (modelos), rules (reglas de negocio), errors y ports; no depende de nada
    application/      casos de uso, DTOs y mappers (DTO → modelo); solo depende de domain
    infrastructure/   controladores, repositorios y servicios
  shared/             lo que usan 2 o más módulos (config, base de datos, guards, interceptores)
prisma/               esquema y migraciones
data/                 datos del seed
test/                 pruebas e2e
```

Reglas:

- El dominio no depende de Nest ni de la base de datos.
- El controlador recibe un DTO, el caso de uso lo convierte a un modelo con un mapper y de ahí para adentro trabaja con modelos.
- Un módulo no importa carpetas internas de otro; lo compartido sube a `shared/`.
- Las constantes van en carpetas `constants/`, nunca al inicio de un archivo.
- Todo el acceso a datos es Prisma Client, sin SQL a mano. Las migraciones son la excepción: llevan lo que Prisma no modela (EXCLUDE, triggers, CHECK, columnas generadas, índices parciales).
- El esquema cambia solo por migraciones (`migrate deploy`, nunca `db push`).
- Los logs (pino) registran cada request, response y error, con los datos sensibles ocultos.

## Nombres en la base

Clave primaria `id_<tabla en singular>`; las claves foráneas llevan el mismo nombre que la clave a la que apuntan. Si una tabla apunta dos veces a la misma, se agrega el papel (`id_user_offered_by`). El código y la API usan `id`; Prisma traduce con `@map`.
