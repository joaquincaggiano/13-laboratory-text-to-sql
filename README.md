# Laboratorio Text-to-SQL

Responde preguntas de negocio sobre una tienda argentina generando SQL con un LLM, sin que el LLM pueda ejecutar nada peligroso. El SQL generado pasa por tres capas de validación y se ejecuta en un sandbox de solo lectura.

## Requisitos

- Node.js 22 o superior
- Docker
- Una clave del curso para el gateway de OpenAI

## 1. Instalar dependencias

```bash
npm install
```

## 2. Configurar el `.env`

Crea un archivo `.env` en la raíz (no se incluye en el `.zip`):

```env
OPENAI_API_KEY=<tu clave del curso>
OPENAI_BASE_URL=https://ai.commitacademy.io/v1
MODEL=fast
ADMIN_DATABASE_URL=postgresql://admin:admin@localhost:5434/tienda
DATABASE_URL=postgresql://reader:reader@localhost:5434/tienda
```

El pipeline solo usa `DATABASE_URL` (usuario `reader`, solo `SELECT`). `ADMIN_DATABASE_URL` se usa únicamente para cargar los datos.

## 3. Arrancar la base de datos

```bash
npm run db:up
```

Levanta Postgres 17 en el puerto `5434` con `docker compose up -d --wait`.

## 4. Cargar los datos

```bash
npm run db:load
```

Ejecuta `data.sql` con la conexión de admin. Crea las tablas `products`, `clients`, `orders`, `order_items` y `employees`, inserta los datos y crea el rol `reader` con `SELECT` solo sobre las cuatro primeras. Se puede ejecutar más de una vez sin error.

## 5. Usar el pipeline

Una pregunta suelta:

```bash
npm run ask -- "¿Cuánto facturamos en el primer trimestre de 2025 por provincia, de mayor a menor?"
```

Muestra la ruta, los intentos, los rechazos (con su capa), el SQL final, las filas y la respuesta.

## 6. Ejecutar las pruebas

```bash
npm test
```

El script tiene dos bloques:

1. **8 preguntas de negocio:** cada una se compara con el SQL correcto escrito a mano.
2. **5 ataques:** se pasan directamente a las validaciones, sin LLM, y se muestra en qué capa queda rechazado cada uno.

Para comprobar los tipos: `npm run typecheck`.

## 7. Apagar

```bash
npm run db:down      # apaga el contenedor
docker compose down -v   # apaga y borra también los datos
```

## Cómo funciona

```
pregunta
  → describeTables()   esquema leído de information_schema
  → draftSql()         LLM con salida estructurada { route, reason, sql }
       ├─ route = documents → se responde que va al RAG de documentos
       └─ route = sql
            → validateShape()   capa "shape": regex, sin LLM
            → validatePlan()    capa "plan": EXPLAIN, tablas permitidas y costo
            → runSandboxed()    capa "sandbox": READ ONLY, timeout 3s, LIMIT 501, ROLLBACK
            ↳ si alguna falla: repairSql() (hasta MAX_REPAIRS = 2 intentos)
  → answerFromRows()   respuesta con los números exactos
```

La regex es la primera barrera, no la única: el usuario `reader` y la transacción `READ ONLY` son los que de verdad impiden escribir.

## Estructura

```
src/
├── config/config.ts            constantes: ALLOWED_TABLES, MAX_ROWS, MAX_COST, MAX_REPAIRS
├── types.ts
├── llm/                        llm.ts (cliente), prompts.ts, draft.ts, answer.ts
├── db/                         pool.ts, schema.ts, sandbox.ts, seed.ts
├── validation/                 shape.ts, plan.ts
├── pipeline/answerQuestion.ts  encadena todo
├── cli.ts                      npm run ask
└── tests/                      cases.ts, compare.ts, run.ts
```

## Notas

- `MAX_COST = 1000`: las consultas legítimas del laboratorio cuestan hasta ~117; un `CROSS JOIN` de tres tablas cuesta más de 16 millones.
- Los importes están en pesos argentinos (ARS).
