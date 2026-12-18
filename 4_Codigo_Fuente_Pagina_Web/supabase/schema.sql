-- ============================================================================
-- PROYECTO INTEGRADO (TIHI43) - INACAP SEDE SANTIAGO SUR
-- DOCENTE: HELTON SMITH BUSTOS SÁEZ
-- ALUMNO: MATÍAS CÓRDOVA GARRIDO
-- SISTEMA MANTENEDOR DE CALIFICACIONES TRIBUTARIAS - NUAM EXCHANGE
-- ARCHIVO 1: ESQUEMA DE BASE DE DATOS DDL (POSTGRESQL 15+ EN SUPABASE)
-- ============================================================================

-- Habilitar extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TABLA: corredores
-- Representa las entidades bursátiles participantes en nuam (Santiago, Lima, Colombia)
CREATE TABLE IF NOT EXISTS public.corredores (
    id_corredor SERIAL PRIMARY KEY,
    rut_corredor VARCHAR(12) NOT NULL UNIQUE,
    nombre_corredor VARCHAR(100) NOT NULL,
    pais VARCHAR(20) NOT NULL DEFAULT 'CHILE' CHECK (pais IN ('CHILE', 'PERU', 'COLOMBIA')),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Comentarios explicativos para documentación institucional
COMMENT ON TABLE public.corredores IS 'Entidades corredoras de bolsa autorizadas en nuam Exchange.';
COMMENT ON COLUMN public.corredores.rut_corredor IS 'RUT o identificación fiscal de la corredora bursátil.';

-- 2. TABLA: perfiles_usuarios
-- Extensión del modelo de autenticación de Supabase (auth.users)
CREATE TABLE IF NOT EXISTS public.perfiles_usuarios (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    id_corredor INT REFERENCES public.corredores(id_corredor) ON DELETE SET NULL,
    nombre_completo VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    rol VARCHAR(20) NOT NULL CHECK (rol IN ('CORREDOR', 'ADMIN_NUAM', 'AUDITOR')),
    fecha_asignacion TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.perfiles_usuarios IS 'Vinculación de cuentas auth.users con su perfil bursátil y corredora.';

-- 3. TABLA: calificaciones_tributarias
-- Entidad central que almacena los 29 factores proporcionales exigidos por el SII (DJ 1948 y DJ 1949)
CREATE TABLE IF NOT EXISTS public.calificaciones_tributarias (
    id_calificacion BIGSERIAL PRIMARY KEY,
    ejercicio_comercial INT NOT NULL CHECK (ejercicio_comercial >= 2020),
    mercado VARCHAR(10) NOT NULL CHECK (mercado IN ('ACCIONES', 'CFI', 'FM')),
    instrumento VARCHAR(50) NOT NULL,
    razon_social_emisor VARCHAR(150),
    fecha_pago DATE NOT NULL,
    secuencia_evento BIGINT NOT NULL CHECK (secuencia_evento >= 10000),
    id_corredor_propietario INT REFERENCES public.corredores(id_corredor) ON DELETE CASCADE,
    es_local BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Factores Proporcionales del 08 al 16 (Factores Tributarios Críticos cuya suma debe ser <= 1.0)
    factor_08 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000 CHECK (factor_08 >= 0),
    factor_09 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000 CHECK (factor_09 >= 0),
    factor_10 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000 CHECK (factor_10 >= 0),
    factor_11 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000 CHECK (factor_11 >= 0),
    factor_12 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000 CHECK (factor_12 >= 0),
    factor_13 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000 CHECK (factor_13 >= 0),
    factor_14 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000 CHECK (factor_14 >= 0),
    factor_15 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000 CHECK (factor_15 >= 0),
    factor_16 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000 CHECK (factor_16 >= 0),

    -- Factores Proporcionales Adicionales del 17 al 37
    factor_17 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_18 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_19 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_20 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_21 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_22 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_23 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_24 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_25 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_26 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_27 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_28 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_29 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_30 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_31 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_32 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_33 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_34 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_35 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_36 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,
    factor_37 NUMERIC(18,8) NOT NULL DEFAULT 0.00000000,

    -- Columna Generada y Restricción Matemática Obligatoria (Regla de Negocio SII)
    suma_factores_8_16 NUMERIC(18,8) GENERATED ALWAYS AS (
        factor_08 + factor_09 + factor_10 + factor_11 + 
        factor_12 + factor_13 + factor_14 + factor_15 + factor_16
    ) STORED,

    observaciones TEXT,
    creado_por UUID,
    ultima_actualizacion TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),

    -- Restricción de Suma Menor o Igual a 1.0
    CONSTRAINT chk_suma_factores_limite CHECK (suma_factores_8_16 <= 1.00000000),

    -- Restricción de Unicidad Compuesta: Asegura que una corredora solo tenga un ajuste por evento bursátil
    CONSTRAINT uk_calificacion_llave UNIQUE NULLS NOT DISTINCT (
        ejercicio_comercial, mercado, instrumento, secuencia_evento, id_corredor_propietario
    )
);

-- Índices B-Tree para optimización de consultas de alta concurrencia
CREATE INDEX IF NOT EXISTS idx_calificaciones_mercado ON public.calificaciones_tributarias(mercado, ejercicio_comercial);
CREATE INDEX IF NOT EXISTS idx_calificaciones_instrumento ON public.calificaciones_tributarias(instrumento);
CREATE INDEX IF NOT EXISTS idx_calificaciones_corredor ON public.calificaciones_tributarias(id_corredor_propietario, es_local);

-- 4. TABLA: auditoria_calificaciones
-- Bitácora inalterable requerida por Decreto N° 7 y Ley N° 21.663
CREATE TABLE IF NOT EXISTS public.auditoria_calificaciones (
    id_auditoria BIGSERIAL PRIMARY KEY,
    id_calificacion BIGINT NOT NULL,
    usuario_id UUID,
    accion VARCHAR(10) NOT NULL CHECK (accion IN ('INSERT', 'UPDATE', 'DELETE')),
    llave_negocio VARCHAR(150) NOT NULL,
    valores_anteriores JSONB,
    valores_nuevos JSONB,
    direccion_ip VARCHAR(45),
    fecha_evento TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.auditoria_calificaciones IS 'Bitácora inalterable de auditoría (Audit Trail) para trazabilidad regulatoria ante el SII.';
