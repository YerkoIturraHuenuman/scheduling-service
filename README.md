# agenda-service

Servicio núcleo del problema **No-show: cupos que no se pierden**. Maneja la agenda, los cupos liberados, la lista de espera y las ofertas. Es parte de un conjunto de 4 repositorios:

| Repo | Rol | Base de datos |
|---|---|---|
| **agenda-service** (este) | Reglas de negocio R1–R7, agenda, cupos, lista de espera, ofertas, panel | PostgreSQL |
| notificaciones-service | Recordatorios priorizados por riesgo de inasistencia | PostgreSQL propia |
| agenda-bff | Un solo punto de entrada para el front; compone las llamadas a los dos servicios | **ninguna** |
| agenda-front | Interfaz de la secretaria y de la jefa (Next.js) | — |

## Cómo ejecutarlo

Requisitos: Node 24+, pnpm, Docker.

```bash
pnpm install
cp .env.example .env
docker compose up -d postgres      # Postgres 17
pnpm migration:run                 # prisma migrate deploy: crea el esquema
pnpm seed                          # carga los CSV del paquete de datos (data/)
pnpm start:dev                     # http://localhost:3001  ·  docs: /docs
```

Todo en contenedores: `docker compose --profile seed run --rm seed && docker compose --profile app up --build`.

Pruebas:

```bash
pnpm test        # unitarias (dominio y casos de uso), sin base de datos
pnpm test:e2e    # contra Postgres real (crea y recarga la base agenda_test)
```

El servidor arranca con un **reloj simulado** (`REFERENCE_NOW=2026-12-16T12:00:00`): "hoy" es la fecha de referencia del paquete y el tiempo avanza normal. Con `REFERENCE_NOW` vacío usa la hora real de America/Santiago.

## Qué hace cada historia

| Historia | Endpoint | Reglas | Criterios |
|---|---|---|---|
| H1 Ver la agenda del día | `GET /api/v1/agenda?fecha&centroId` | R6, R7 | CA5 |
| H2 Registrar llegó / no asistió / canceló | `PATCH /api/v1/citas/:id/estado` | R1, R2 | CA3, CA4 |
| H3 A quién ofrecer un cupo, y por qué | `GET /api/v1/cupos`, `GET /api/v1/cupos/:id/candidatos` | R2, R3, R4 | CA1 |
| H4 Registrar la respuesta y pasar a la siguiente | `POST /api/v1/cupos/:id/ofertas`, `POST /api/v1/ofertas/:id/respuesta` | R5 | CA2 |
| H5 Panel de la jefa | `GET /api/v1/panel/resumen`, `GET /api/v1/panel/ofertas` | R2, R5 | extra |

Cada historia vive en su rama (`feature/hu-N-...`); `test/integracion-local` las tiene todas mergeadas.

## Dónde está cada regla

| Regla | Dónde |
|---|---|
| R1 estados | `src/agenda/domain/entities/estado-cita.ts` y `Cita.transicionarA` |
| R2 cupo liberado (≥ 60 min) | `src/agenda/domain/entities/cupo.entity.ts` |
| R3 orden de la lista | `src/lista-espera/domain/entities/entrada-lista-espera.ts` (especificación) y `lista_espera_orden_idx` (ejecución en Postgres) |
| R4 elegibilidad | `ListaEsperaRepository` (una consulta con `NOT EXISTS` sobre las citas) |
| R5 ofertas | `src/ofertas/` + triggers de la migración `…005-ofertas.ts` |
| R6 un box, una cita por hora | restricción `EXCLUDE USING gist` en la tabla `citas` |
| R7 riesgo de inasistencia | `src/agenda/domain/entities/riesgo-inasistencia.ts` |

## Arquitectura

Monolito modular por servicio, con capas hexagonales dentro de cada módulo (`domain` → `application` → `infrastructure`). Los módulos no importan carpetas internas de otros: se hablan por casos de uso exportados y puertos (`ofertas` usa `lista-espera` y `agenda` así). El dominio no depende de Nest ni de la base de datos.

Producción: configuración validada al arrancar (zod), esquema solo por migraciones de Prisma (`prisma migrate deploy`, nunca `db push`), transacciones con bloqueo de filas, logs estructurados (pino) con id de petición, helmet, CORS por lista, límite de peticiones, health `live`/`ready`, Dockerfile multi-etapa sin root, SQL parametrizado, CI.

## Decisiones

- **Tiempos "de pared"**: el centro trabaja en una sola zona horaria, así que las columnas son `timestamp` sin zona y se leen/escriben como hora local del centro. Evita desfases por cambio de horario.
- **R6 en la base**: la garantía contra dos citas en un box a la misma hora es una restricción `EXCLUDE`. Una validación en código tendría una carrera entre dos secretarias.
- **R5 en la base**: triggers impiden `DELETE`, `TRUNCATE` y cambios a una oferta ya respondida; un índice único parcial impide dos ofertas pendientes del mismo cupo.
- **Rechazo o no respuesta → siguiente automático** (CA2): al registrar la respuesta, el sistema crea la oferta para la siguiente persona. Así "quedan registradas las dos ofertas".
- **Aceptar → cita nueva**: quien acepta recibe una cita `agendada` en el mismo profesional, box y horario; el cupo queda `recuperado` y la persona sale de la espera activa. El tipo de consulta de esa cita es *Primera consulta* (código N°231 = 1), porque el dato no viene en la lista de espera.
- **R1 estricta**: `llegó` solo se alcanza desde `confirmada`, tal como dice el enunciado.
- **R7**: cuenta días distintos con no_asistio entre `referencia − 90 días` y `referencia`, uniendo el historial importado y las citas de la agenda marcadas no_asistio. El riesgo se mide siempre desde la fecha de referencia, aunque se consulte otro día.
- **Datos**: todas las citas se asignan al centro `CEN-01` (`LEEME.txt`). El historial trae una fila exacta repetida (PAC-206, 2026-11-02): se descarta con `UNIQUE`.
- **Catálogos N°231**: se cargan las listas oficiales completas (especialidad, consulta clínica, tipo de identificador, región, comuna) y las tablas referencian esos códigos.
- **Todo el acceso a datos es Prisma Client, sin SQL escrito a mano.** Las migraciones son la única excepción (son SQL porque llevan lo que Prisma no modela). Los joins van con `include`, los totales con `count`/`groupBy`, y lo que no tiene equivalente directo se resuelve en la aplicación con pocas consultas.
- **R3 y R4 con muchas personas en espera**: el orden y el `LIMIT` los hace la base con `lista_espera_orden_idx` (`orderBy` + `take`). R4 primero busca las pocas citas que se cruzan con el cupo y excluye a esas personas con `notIn`; no se trae la lista completa.
- **Sin `FOR UPDATE`** (Prisma no lo tiene): `UnitOfWork.run` usa aislamiento `SERIALIZABLE`. Si dos operaciones se pisan, Postgres aborta una y se repite entera (hasta 6 veces); si aun así no cabe, responde 409 `CONFLICTO_DE_CONCURRENCIA`. Además, las escrituras críticas son condicionales (`estado = 'pendiente'`).
- **Las reglas viven en la base**: R6 (EXCLUDE), R5 (triggers), los CHECK, la columna generada `prioridad_rank` y los índices parciales están en `prisma/migrations/*.sql`, porque Prisma no los modela. `prisma/schema.prisma` describe las tablas como las usa el código. Para una migración nueva: `pnpm migration:create` y escribir el SQL.
- **Pruebas e2e**: cada ejecución crea una base nueva (`agenda_test_<sufijo>`) con `prisma migrate deploy` y carga el seed. Son desechables: `docker compose down -v` las borra. Se prueba R5 con `deleteMany`/`update` sobre ofertas; el bloqueo de `TRUNCATE` queda en el trigger de la migración, sin prueba, porque Prisma no ofrece `TRUNCATE`.
- **Errores de base**: Prisma los envuelve de formas distintas; `errorDePostgres` los reduce al SQLSTATE para responder 409/422 en vez de 500.

## Pregunta de defensa: ¿y con 5.000 personas en la lista de espera?

El orden **no se hace en memoria**. R3 es `ORDER BY prioridad_rank, fecha_ingreso, paciente_id` sobre el índice parcial `lista_espera_orden_idx (centro, especialidad, prioridad_rank, fecha_ingreso, paciente_id) WHERE estado = 'activa'`, con `LIMIT`. Postgres recorre el índice desde el principio y se detiene al reunir al primer candidato elegible: el costo depende de cuántos se saltan por R4, no del tamaño de la lista. `prioridad_rank` es una columna generada (Alta=1, Media=2, Baja=3) para que el orden por prioridad sea indexable. El listado de la lista de espera también pagina en la base. Una prueba e2e comprueba que el orden de SQL coincide con la función de dominio.

## Qué quedó fuera

Login real, envío real de llamadas o mensajes e integración con la ficha clínica (fuera de alcance del enunciado); autenticación entre servicios; colas/eventos entre servicios (la coordinación es HTTP síncrona).

## Cómo usé y validé la IA

Construido con Claude Code, trabajando por historias. La IA propuso la arquitectura y escribió código y pruebas; yo fijé el alcance, las decisiones de arquitectura (microservicios, BFF sin base de datos) y revisé cada decisión de negocio. Para validar no me basé en que "se vea bien": cada regla tiene prueba unitaria, los criterios CA1–CA5 se ejecutan contra Postgres real con los datos del paquete (`pnpm test:e2e`), y los casos adicionales de `ejemplos_aceptacion.json` (PAC-070 de otro centro, PAC-060 saltado por tener otra cita) están cubiertos. Dos errores reales aparecieron al ejecutar y no al leer el código: un parámetro SQL sin usar y un `TRUNCATE` que el trigger no bloqueaba; ambos quedaron con prueba.
