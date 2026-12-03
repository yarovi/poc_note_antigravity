# Notes Manager

Aplicación web para registrar, consultar, editar y organizar notas personales.

## Objetivo

Desarrollar una prueba de concepto (POC) que permita evaluar las capacidades de los agentes de desarrollo asistido por inteligencia artificial mediante Spec-Driven Development (SDD) simplificado.

## Stack tecnológico

- Node.js 26
- Next.js
- TypeScript
- Tailwind CSS
- Supabase PostgreSQL
- Vercel

El detalle técnico se encuentra en [architecture.md](docs/architecture.md).

## Documentación

| Documento | Propósito |
|---|---|
| [AGENTS.md](AGENTS.md) | Instrucciones operativas del agente. |
| [constitution.md](docs/constitution.md) | Principios y restricciones. |
| [specification.md](docs/specification.md) | Requisitos funcionales. |
| [architecture.md](docs/architecture.md) | Arquitectura y decisiones técnicas. |
| [acceptance.md](docs/acceptance.md) | Criterios de aceptación. |

## Estado del proyecto

Implementación actualizada por **CR-01** (migración a Supabase PostgreSQL). Pendiente de ejecución de pruebas reales con credenciales Supabase y fase `VALIDATE`.

## Ejecución

### Requisitos previos

- Node.js `26.13.1`
- npm `11.20.0`
- Proyecto gratuito de Supabase inicializado con [`supabase/init.sql`](supabase/init.sql).

### Instalación y configuración

```bash
npm install
cp .env.example .env.local
```

1. En el panel de Supabase (**SQL Editor**), ejecuta el script [`supabase/init.sql`](supabase/init.sql) para crear la tabla `public.notes`, su índice y las reglas de Row Level Security (RLS) que bloquean el acceso directo desde clientes públicos.
2. Configura en `.env.local` (y en variables de entorno de Vercel para despliegue) las credenciales exclusivamente de servidor:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Opcionalmente en local (obligatorio en producción sobre HTTPS), define `BASIC_AUTH_USER` y `BASIC_AUTH_PASSWORD` en `.env.local` para activar HTTP Basic Auth.

### Comandos disponibles

```bash
# Servidor de desarrollo
npm run dev

# Compilación de producción y arranque
npm run build
npm run start

# Verificación de tipos y análisis estático
npm run typecheck
npm run lint

# Pruebas unitarias (sin conexión a base de datos)
npm run test:unit

# Pruebas de integración contra Supabase PostgreSQL real
npm run test:integration

# Pruebas funcionales E2E con Playwright contra Supabase PostgreSQL real
npm run test:e2e
```

## Presupuesto

USD 0, conforme a las restricciones establecidas en `docs/constitution.md`.