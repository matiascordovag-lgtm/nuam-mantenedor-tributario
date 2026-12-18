# nuam Exchange — Mantenedor de Calificaciones Tributarias (DJ 1948 / DJ 1949)
## Proyecto Integrado (TIHI43) — INACAP Sede Santiago Sur
### Docente Experto: Helton Smith Bustos Sáez
### Estudiante: Matías Córdova Garrido

---

## 📌 1. Descripción del Proyecto

Aplicación web institucional desarrollada para **nuam Exchange** (holding bursátil de Santiago, Lima y Colombia) bajo el **Modelo de Vistas 4+1 de Philippe Kruchten**, implementando la **Opción 2: Arquitectura Serverless / Backend-as-a-Service (React + Supabase)** de la Guía Metodológica de INACAP.

### Capacidades del Sistema:
1. **Cálculo Matemático de 29 Factores Proporcionales (Factores 8 al 37):** Precisión estricta a 8 decimales (`NUMERIC(18,8)`) con validación obligatoria en tiempo real de la regla del SII:
   $$\sum_{i=8}^{16} \text{Factor}_i \le 1.00000000$$
2. **Aislamiento Multi-Tenant por Corredora (Row Level Security - RLS):** Cada corredora (LarraínVial, Banchile, Santander, etc.) puede registrar ajustes locales (`es_local = TRUE`) con prioridad visual sin sobrescribir los datos oficiales de la Bolsa ni los de competidores.
3. **Ingesta Masiva de Archivos CSV:** Previsualización y validación en 2 pasos de lotes de hasta 10.000 filas en menos de 3 segundos con reporte de errores por fila y columna.
4. **Bitácora Inalterable de Auditoría (Audit Trail):** Registro automático e inmutable con triggers de PostgreSQL y capturas transaccionales JSONB (Decreto N° 7 y Ley N° 21.663).
5. **Sincronización Reactiva en Tiempo Real:** Canales WebSockets (`postgres_changes`) para actualización instantánea sin recargar la página (F5).

---

## 🚀 2. Puesta en Marcha Rápida (En 2 Pasos)

El proyecto cuenta con un **Modo DEMO / Simulado Integrado**, lo que significa que **puedes ejecutarlo y probarlo inmediatamente** en tu navegador sin necesidad de configurar Supabase primero.

### Paso 1: Abrir la carpeta del proyecto en una terminal
```bash
cd C:\Users\matia\.gemini\antigravity\scratch\nuam-mantenedor-tributario
```

### Paso 2: Instalar dependencias y levantar el servidor de desarrollo
```bash
npm install
npm run dev
```

La aplicación se abrirá automáticamente en tu navegador en `http://localhost:3000`.

---

## 🗄️ 3. Conexión con Supabase Cloud (Hacerlo Real en la Nube)

Cuando desees conectarlo con una base de datos real en la nube:

1. Ingresa a [https://supabase.com](https://supabase.com) y crea un proyecto gratuito llamado `nuam-tributario`.
2. Ve al menú **SQL Editor** en Supabase y ejecuta secuencialmente los 4 archivos ubicados en la carpeta `supabase/`:
   * `supabase/schema.sql` (Crea las 4 tablas con tipos `NUMERIC(18,8)` y restricciones).
   * `supabase/rls_policies.sql` (Activa el aislamiento multi-tenant por RLS).
   * `supabase/triggers_auditoria.sql` (Crea la bitácora inalterable y el trigger PL/pgSQL).
   * `supabase/seed.sql` (Inserta las corredoras y calificaciones oficiales de prueba).
3. Ve a **Project Settings -> API** en Supabase y copia:
   * **Project URL**
   * **Project API Key (anon / public)**
4. Abre el archivo `.env` en la raíz de este proyecto y pega tus credenciales:
   ```env
   VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```
5. Reinicia el comando `npm run dev` y la app estará conectada 100% en vivo a tu base de datos cloud con WebSockets activos.

---

## 🧪 4. Guía para Demostración al Docente (Defensa de Proyecto)

Para obtener la máxima calificación ante el profesor **Helton Smith Bustos Sáez**, realiza los siguientes pasos en la interfaz:

1. **Demostración de Aislamiento Multi-Tenant (Vista Lógica / RLS):**
   * En la esquina superior derecha, selecciona el usuario **LarraínVial Corredora**. Verás en la grilla el registro oficial de `LTM` y un badge ámbar indicando su propio *Ajuste Local*.
   * Cambia al usuario **Banchile Corredores**. Observa cómo el ajuste local de LarraínVial desaparece automáticamente gracias a las reglas RLS, mostrando solo el dato oficial de nuam.
   * Cambia al usuario **Administrador Bolsa nuam**. Podrás visualizar la totalidad de los datos globales.

2. **Demostración de la Regla de Negocio SII (Motor Matemático):**
   * Haz clic en **+ Nuevo Ajuste** o edita un instrumento existente.
   * Modifica los factores para que la suma del Factor 8 al 16 supere `1.00000000` (ej. 1.05000000).
   * Observa la barra de progreso en rojo alertando la violación de la regla y cómo el botón de guardar se bloquea automáticamente para proteger la integridad fiscal.

3. **Demostración de Ingesta Masiva CSV (RF-03):**
   * Haz clic en **Carga Masiva CSV**.
   * Arrastra el archivo de prueba incluido: `sample_data/carga_masiva_ejemplo.csv`.
   * Verifica cómo el benchmark procesa y valida las filas en menos de **50 ms**, mostrando el conteo de filas válidas y permitiendo confirmar el lote con un solo clic.

4. **Demostración de Bitácora Inalterable (Decreto N° 7 / RNF-05):**
   * Haz clic en **Bitácora Audit Trail**.
   * Revisa la lista inmutable de transacciones generadas por los triggers y haz clic en el ícono de ojo para ver la comparación *Diff JSONB* (estado previo vs estado persistido).

---

## 📂 5. Estructura del Repositorio (Vista de Desarrollo 4+1)

```
nuam-mantenedor-tributario/
├── public/
├── sample_data/
│   └── carga_masiva_ejemplo.csv       <- CSV de prueba para importación masiva
├── src/
│   ├── components/                    <- Componentes de interfaz de usuario desacoplados
│   │   ├── AuditTrailModal.tsx        <- Modal de inspección de bitácora inalterable
│   │   ├── CsvImportModal.tsx         <- Modal de carga masiva con drag & drop
│   │   ├── FactorEditorModal.tsx      <- Modal de edición y cálculo de factores
│   │   ├── FilterToolbar.tsx          <- Barra de filtros por mercado y periodo
│   │   ├── Navbar.tsx                 <- Barra institucional y simulador multi-tenant
│   │   ├── StatusBadge.tsx            <- Badge de origen oficial vs local
│   │   └── TaxRatingTable.tsx         <- Grilla con los 29 factores proporcionales
│   ├── hooks/                         <- Custom Hooks de estado y servicios
│   │   ├── useAuth.ts                 <- Gestión de contexto de usuario y roles
│   │   ├── useFactorCalculator.ts     <- Estado y cálculo en vivo de factores
│   │   ├── useRealtimeSubscription.ts <- Suscripción a WebSockets de Supabase
│   │   └── useTaxRatings.ts           <- Lógica CRUD, aislamiento RLS y caché
│   ├── lib/
│   │   └── supabaseClient.ts          <- Singleton de conexión al SDK de Supabase
│   ├── pages/
│   │   └── RatingsDashboardPage.tsx   <- Página principal del mantenedor
│   ├── types/
│   │   ├── database.types.ts          <- Tipos TypeScript generados de PostgreSQL
│   │   └── taxRatings.types.ts        <- Interfaces del dominio bursátil
│   ├── utils/
│   │   ├── csvValidator.ts            <- Parser y validador de archivos masivos CSV
│   │   ├── factorFormulas.ts          <- Fórmulas SII, redondeo exacto a 8 decimales
│   │   ├── formatters.ts              <- Formateo de RUT, fechas y moneda
│   │   └── mockData.ts                <- Datos de prueba iniciales para modo local
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── supabase/                          <- Código SQL para Supabase Cloud
│   ├── schema.sql                     <- Esquema relacional DDL (PostgreSQL 15+)
│   ├── rls_policies.sql               <- Políticas Row Level Security
│   ├── triggers_auditoria.sql         <- Triggers automáticos PL/pgSQL
│   └── seed.sql                       <- Datos iniciales de corredoras y eventos
├── .env.example
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```
