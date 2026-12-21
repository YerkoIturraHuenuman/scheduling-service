# scheduling-service

Servicio núcleo del problema **No-show: cupos que no se pierden**. Maneja la agenda, los cupos liberados, la lista de espera y las ofertas. Es parte de un conjunto de 4 repositorios:

| Repo | Rol | Base de datos |
|---|---|---|
| **scheduling-service** (este) | Reglas de negocio R1–R7, agenda, cupos, lista de espera, ofertas, panel | PostgreSQL |
| notifications-service | Recordatorios priorizados por riesgo de inasistencia | PostgreSQL propia |
| scheduling-bff | Un solo punto de entrada para el front; compone las llamadas a los dos servicios | **ninguna** |
| scheduling-front | Interfaz de la secretaria y de la jefa (Next.js) | ninguna |

## Cómo ejecutarlo

Requisitos: Node 24+, pnpm, Docker.

```bash
pnpm install
cp .env.example .env
docker compose up -d postgres
pnpm migration:run
pnpm seed
pnpm start:dev
```

La API queda en http://localhost:3001 (docs en `/docs`). Toda ruta salvo `/health/*` exige `Authorization: Bearer` con el JWT firmado por el BFF; se verifica con la clave pública `JWT_PUBLIC_KEY` (y `JWT_PUBLIC_KEY_PREVIOUS` mientras se rota). Quien actúa sale del token y el panel de jefatura exige rol `manager`. `/docs` solo existe con `SWAGGER_ENABLED=true`.

Todo en contenedores: `docker compose --profile seed run --rm seed && docker compose --profile app up --build`. La imagen aplica las migraciones al arrancar y escucha en el puerto 4102, el que asigna el repo de infra.

Pruebas:

```bash
pnpm test
pnpm test:e2e
```

`pnpm test` corre las pruebas unitarias con cobertura y falla si dominio, casos de uso, guardias, filtros y servicios bajan de 80 % (líneas, ramas, funciones y sentencias). Controladores y repositorios no cuentan en ese número: los cubre `pnpm test:e2e` contra Postgres real.

El servidor arranca con un **reloj simulado** (`REFERENCE_NOW=2026-12-16T12:00:00`): «hoy» es la fecha de referencia del paquete y el tiempo avanza normal. Con `REFERENCE_NOW` vacío usa la hora real de America/Santiago.

## Qué hace cada historia

| Historia | Endpoint | Reglas | Criterios |
|---|---|---|---|
| H1 Ver la agenda del día | `GET /api/v1/schedule?date&centerId` | R6, R7 | CA5 |
| H2 Registrar llegó / no asistió / canceló | `PATCH /api/v1/appointments/:id/status` | R1, R2 | CA3, CA4 |
| H3 A quién ofrecer un cupo, y por qué | `GET /api/v1/slots`, `GET /api/v1/slots/:id/candidates` | R2, R3, R4 | CA1 |
| H4 Registrar la respuesta y pasar a la siguiente | `POST /api/v1/slots/:id/offers`, `POST /api/v1/offers/:id/response` | R5 | CA2 |
| Acceso: validar código de personal | `POST /api/v1/users/verify-access-code` | — | — |
| H5 Panel de jefatura | `GET /api/v1/dashboard/summary`, `GET /api/v1/dashboard/lost`, `GET /api/v1/dashboard/offers` | R2, R5 | extra |

## Dónde está cada regla

| Regla | Dónde |
|---|---|
| R1 estados | `src/schedule/domain/entities/appointment-status.ts` y `Appointment.transitionTo` |
| R2 cupo liberado (≥ 60 min) | `src/schedule/domain/entities/slot.entity.ts` |
| R3 orden de la lista | `src/waitlist/domain/entities/waitlist-entry.ts` (especificación) y `order_waitlist_idx` (ejecución en Postgres) |
| R4 elegibilidad | `WaitlistRepository` (excluye a quien se cruza con el cupo) |
| R5 ofertas | `src/offers/` y los triggers de la migración de ofertas |
| R6 un box, una cita por hora | restricción `EXCLUDE USING gist` llamada `room_appointments_no_overlap` |
| R7 riesgo de inasistencia | `src/schedule/domain/entities/no-show-risk.ts` |

## Arquitectura

Monolito modular por servicio, con capas hexagonales dentro de cada módulo (`domain` → `application` → `infrastructure`). Los módulos no importan carpetas internas de otros. El dominio no depende de Nest ni de la base de datos. Las constantes viven en carpetas `constants/` junto a cada capa, nunca al inicio de un archivo.

Producción: configuración validada al arrancar (zod), esquema solo por migraciones de Prisma (`prisma migrate deploy`, nunca `db push`), transacciones Serializable con reintento, logs estructurados (pino) con id de petición, helmet, CORS por lista, límite de peticiones, health `live`/`ready`, Dockerfile multi-etapa sin root y verificación del JWT del BFF con clave pública (el núcleo no puede fabricar tokens).

## Decisiones

- **Tiempos «de pared»**: el centro trabaja en una sola zona horaria, así que las columnas son `timestamp` sin zona y se leen/escriben como hora local del centro.
- **R6 en la base**: la garantía contra dos citas en un box a la misma hora es una restricción `EXCLUDE`. Una validación en código tendría una carrera entre dos secretarias.
- **R5 en la base**: triggers impiden `DELETE`, `TRUNCATE` y cambios a una oferta ya respondida; un índice único parcial impide dos ofertas pendientes del mismo cupo.
- **Rechazo o no respuesta → siguiente automático** (CA2): al registrar la respuesta se crea la oferta para la siguiente persona; así quedan registradas las dos ofertas.
- **Aceptar → cita nueva**: quien acepta recibe una cita `confirmed` (el paquete no dice qué estado lleva; se eligió confirmada porque la persona ya aceptó por teléfono) con el mismo profesional, box y horario; el cupo queda `recovered`.
- **R1 estricta**: `arrived` solo se alcanza desde `confirmed`.
- **R7**: cuenta días distintos con no_show entre `referencia − 90 días` y `referencia`, uniendo el historial importado y las citas de la agenda marcadas no_show.
- **Datos**: todas las citas se asignan al centro `CEN-01`. El historial trae una fila exacta repetida (PAC-206, 2026-11-02): se descarta con `UNIQUE`. Los archivos de datos siguen en español porque son el paquete entregado; el seed los traduce a valores en inglés.
- **Catálogos N°231**: se cargan las listas oficiales completas y las tablas referencian esos códigos.
- **Todo el acceso a datos es Prisma Client, sin SQL escrito a mano.** Las migraciones son la única excepción, porque llevan lo que Prisma no modela (EXCLUDE, triggers, CHECK, columnas generadas, índices parciales).
- **Aislamiento Serializable**: `UnitOfWork.run` reintenta hasta 6 veces si Postgres aborta una de dos operaciones que se pisan; si aun así no cabe, responde 409. Las escrituras críticas además son condicionales.
- **Errores de base**: Prisma los envuelve de formas distintas; `postgresError` los reduce al SQLSTATE para responder 409/422 en vez de 500.

## Pregunta de defensa: ¿y con 5.000 personas en la lista de espera?

El orden **no se hace en memoria**. R3 es `ORDER BY priority_rank, entry_date, patient_id` sobre el índice parcial `order_waitlist_idx (center, specialty, priority_rank, entry_date, patient_id) WHERE status = 'active'`, con `LIMIT`. Postgres recorre el índice desde el principio y se detiene al reunir al primer candidato elegible: el costo depende de cuántos se saltan por R4, no del tamaño de la lista. `priority_rank` es una columna generada (High=1, Medium=2, Low=3) para que el orden por prioridad sea indexable. El listado también pagina en la base. Una prueba e2e comprueba que el orden de SQL coincide con la función de dominio.

## Convención de nombres en la base

Toda clave primaria se llama `id_<tabla en singular>` (`id_user`, `id_role`, `id_slot`) y toda clave foránea lleva el mismo nombre que la clave a la que apunta (`users.id_role` → `roles.id_role`). Si una tabla apunta dos veces a la misma, se agrega el papel: `id_user_offered_by`, `id_user_answered_by`, `id_appointment_recovered`. Los roles son un catálogo numérico: `1 = secretary`, `2 = manager`. El código en TypeScript y la API siguen usando `id` y `code`; Prisma hace la traducción con `@map`.

## Qué quedó fuera

Login real con contraseña, envío real de llamadas o mensajes, integración con la ficha clínica y eventos entre servicios (la coordinación es HTTP síncrona).

## Cómo usé y validé la IA

Construido con Claude Code, trabajando por historias. La IA propuso la arquitectura y escribió código y pruebas; yo fijé el alcance, las decisiones de arquitectura (microservicios, BFF sin base de datos) y revisé cada decisión de negocio. Cada regla tiene prueba unitaria, los criterios CA1–CA5 se ejecutan contra Postgres real con los datos del paquete (`pnpm test:e2e`) y los casos adicionales de `ejemplos_aceptacion.json` están cubiertos.
