# 💰 Cuentas en Orden

App para que una pareja administre sus finanzas mensuales juntos: gastos, ingresos, presupuestos, gastos fijos, tarjetas en cuotas, pesos y dólares.

## Stack

- **React 19 + TypeScript + Vite**
- **Tailwind CSS v4** con design tokens propios (modo claro/oscuro)
- **Supabase** (Postgres + Auth + Realtime + Row Level Security)
- **TanStack Query** (datos del servidor) y **Zustand** (estado local)
- **Vitest** para tests de la lógica financiera
- Futuro: **Capacitor** para publicar en Play Store y App Store

## Empezar

```bash
pnpm install
pnpm run dev        # http://localhost:5173
pnpm test           # tests
pnpm run build      # build de producción
```

## Configurar Supabase (necesario desde la Fase 1)

1. Crear un proyecto gratis en https://supabase.com
2. En **SQL Editor**, ejecutar `supabase/migrations/0001_initial_schema.sql`
3. Copiar `.env.example` a `.env.local` y completar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`
   (Project Settings → API)

## Estructura

```
src/
  components/
    ui/          Componentes base del design system (Button, Card, Input, Sheet…)
    layout/      AppShell (navegación inferior / lateral), PageHeader
  features/      Módulos por funcionalidad (transactions, budgets…)
  lib/           Lógica pura: money (centavos), categories, supabase
  pages/         Pantallas
  stores/        Estado local (tema)
supabase/
  migrations/    Esquema SQL versionado
```

## Reglas del proyecto

- **Dinero siempre en centavos enteros** (`bigint` en la base, `number` entero en el cliente). Ver `src/lib/money.ts`.
- **Mobile-first**: se diseña para el celular y se adapta a escritorio.
- **Cargar un gasto en menos de 5 segundos**.
- Toda la lógica financiera lleva tests.

## Roadmap

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Fundamentos: proyecto, design system, layout, esquema de datos | ✅ |
| 1 | MVP: login, hogar + invitación, cuentas, categorías, movimientos, dashboard real | ✅ |
| 2 | Gastos fijos, vencimientos, tarjetas con cuotas | ✅ |
| 3 | Presupuestos, división en pareja, "quién debe a quién" | ✅ |
| 4 | ARS/USD con cotizaciones, metas de ahorro | ✅ |
| 5 | Reportes, insights, exportación | ✅ |
| 6 | PWA offline, notificaciones, pulido | ✅ |
| 7 | Capacitor → Play Store / App Store | ⏳ |

## Publicar gratis en Netlify

1. Subí el repositorio a GitHub.
2. En **Netlify → Add new site → Import an existing project**, elegí el repo (detecta `netlify.toml` automáticamente: `pnpm run build` → `dist`).
3. En **Site configuration → Environment variables**, cargá:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. En **Supabase → Authentication → URL Configuration**, poné tu URL de Netlify (ej. `https://cuentas-en-orden.netlify.app`) como **Site URL** y agregala a **Redirect URLs**.
5. ¡Listo! Ambos pueden abrirla desde el celular e instalarla en la pantalla de inicio como app nativa.
