-- ============================================================================
-- PROYECTO INTEGRADO (TIHI43) - INACAP SEDE SANTIAGO SUR
-- ARCHIVO 4: DATOS SEMILLA (SEED DATA) REALISTAS DE LA BOLSA NUAM
-- CORREDORAS, EMISORES CHILENOS Y CALIFICACIONES TRIBUTARIAS
-- ============================================================================

-- 1. Inserción de Corredoras Bursátiles
INSERT INTO public.corredores (id_corredor, rut_corredor, nombre_corredor, pais, activo)
VALUES 
    (1, '96541230-5', 'LarraínVial Corredora de Bolsa S.A.', 'CHILE', TRUE),
    (2, '96782340-1', 'Banchile Corredores de Bolsa S.A.', 'CHILE', TRUE),
    (3, '96893450-K', 'Santander Corredores de Bolsa Ltda.', 'CHILE', TRUE),
    (4, '96904560-8', 'BTG Pactual Chile Corredores de Bolsa', 'CHILE', TRUE),
    (5, '96555111-2', 'Credicorp Capital Corredores de Bolsa', 'CHILE', TRUE)
ON CONFLICT (id_corredor) DO NOTHING;

-- Sincronizar secuencia de corredores
SELECT setval('public.corredores_id_corredor_seq', (SELECT MAX(id_corredor) FROM public.corredores));

-- 2. Calificaciones Oficiales del Mercado nuam (es_local = FALSE, id_corredor_propietario = NULL)
INSERT INTO public.calificaciones_tributarias (
    ejercicio_comercial, mercado, instrumento, razon_social_emisor, fecha_pago, secuencia_evento,
    id_corredor_propietario, es_local,
    factor_08, factor_09, factor_10, factor_11, factor_12, factor_13, factor_14, factor_15, factor_16,
    observaciones
) VALUES
-- Evento 1: LATAM Airlines Group S.A.
(
    2026, 'ACCIONES', 'LTM', 'LATAM Airlines Group S.A.', '2026-05-15', 10001,
    NULL, FALSE,
    0.45000000, 0.25000000, 0.10000000, 0.05000000, 0.05000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000,
    'Dividendo Provisorio N° 142 oficial publicado por la Bolsa de Santiago'
),
-- Evento 2: Banco de Chile
(
    2026, 'ACCIONES', 'CHILE', 'Banco de Chile', '2026-04-20', 10002,
    NULL, FALSE,
    0.50000000, 0.20000000, 0.15000000, 0.05000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000,
    'Dividendo Definitivo Ejercicio 2025'
),
-- Evento 3: Sociedad Química y Minera de Chile (SQM-B)
(
    2026, 'ACCIONES', 'SQM-B', 'Sociedad Química y Minera de Chile S.A.', '2026-06-10', 10003,
    NULL, FALSE,
    0.60000000, 0.15000000, 0.10000000, 0.05000000, 0.02000000, 0.01000000, 0.00000000, 0.00000000, 0.00000000,
    'Dividendo Eventual Serie B'
),
-- Evento 4: Falabella S.A.
(
    2026, 'ACCIONES', 'FALABELLA', 'Falabella S.A.', '2026-05-28', 10004,
    NULL, FALSE,
    0.35000000, 0.30000000, 0.15000000, 0.05000000, 0.05000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000,
    'Dividendo Ordinario N° 89'
),
-- Evento 5: Fondo Mutuo Santander Liquidez
(
    2026, 'FM', 'FM-SANT-LIQ', 'Santander Asset Management AGF', '2026-07-01', 10005,
    NULL, FALSE,
    0.80000000, 0.10000000, 0.05000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000,
    'Reparto de Beneficios Serie A'
),
-- Evento 6: Cuota Fondo Inversión Celfin Renta
(
    2026, 'CFI', 'CFIRV-A', 'BTG Pactual Renta Variable Chile Fondo de Inversión', '2026-08-14', 10006,
    NULL, FALSE,
    0.40000000, 0.30000000, 0.20000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000,
    'Disminución de Capital y Utilidades Acumuladas'
)
ON CONFLICT DO NOTHING;

-- 3. Ajuste Local de Ejemplo: LarraínVial (id_corredor = 1) ajusta la calificación de LTM localmente
INSERT INTO public.calificaciones_tributarias (
    ejercicio_comercial, mercado, instrumento, razon_social_emisor, fecha_pago, secuencia_evento,
    id_corredor_propietario, es_local,
    factor_08, factor_09, factor_10, factor_11, factor_12, factor_13, factor_14, factor_15, factor_16,
    observaciones
) VALUES (
    2026, 'ACCIONES', 'LTM', 'LATAM Airlines Group S.A.', '2026-05-15', 10001,
    1, TRUE,
    0.52277431, 0.20000000, 0.10000000, 0.05000000, 0.05000000, 0.00000000, 0.00000000, 0.00000000, 0.00000000,
    'Ajuste local aplicado por LarraínVial para clientes institucionales según DJ 1948'
)
ON CONFLICT DO NOTHING;
