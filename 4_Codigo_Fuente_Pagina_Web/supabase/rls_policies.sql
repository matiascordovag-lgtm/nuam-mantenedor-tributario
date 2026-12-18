-- ============================================================================
-- PROYECTO INTEGRADO (TIHI43) - INACAP SEDE SANTIAGO SUR
-- ARCHIVO 2: POLÍTICAS DE SEGURIDAD A NIVEL DE FILA (ROW LEVEL SECURITY - RLS)
-- PLATAFORMA: POSTGRESQL EN SUPABASE CLOUD
-- ============================================================================

-- 1. ACTIVACIÓN DE RLS EN TODAS LAS TABLAS CRÍTICAS
ALTER TABLE public.corredores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles_usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calificaciones_tributarias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auditoria_calificaciones ENABLE ROW LEVEL SECURITY;

-- 2. FUNCIONES DE APOYO PARA EVALUACIÓN DE ROLES Y CORREDORAS
CREATE OR REPLACE FUNCTION public.obtener_corredor_usuario()
RETURNS INTEGER AS $$
    SELECT id_corredor FROM public.perfiles_usuarios WHERE id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.es_admin_nuam()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.perfiles_usuarios 
        WHERE id = auth.uid() AND rol = 'ADMIN_NUAM'
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.es_auditor()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.perfiles_usuarios 
        WHERE id = auth.uid() AND rol = 'AUDITOR'
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ============================================================================
-- 3. POLÍTICAS RLS PARA: calificaciones_tributarias
-- ============================================================================

-- Lectura (SELECT):
-- - Corredor: Puede leer las calificaciones oficiales (es_local = FALSE) Y sus propios ajustes locales.
-- - Admin nuam: Puede leer todas.
-- - Auditor: Puede leer todas.
CREATE POLICY "rls_calificaciones_select"
ON public.calificaciones_tributarias
FOR SELECT
TO authenticated
USING (
    es_local = FALSE 
    OR id_corredor_propietario = public.obtener_corredor_usuario()
    OR public.es_admin_nuam()
    OR public.es_auditor()
);

-- Inserción (INSERT):
-- - Corredor: Solo puede insertar registros locales (es_local = TRUE) asignados a su propio id_corredor.
-- - Admin nuam: Puede insertar registros oficiales (es_local = FALSE).
CREATE POLICY "rls_calificaciones_insert"
ON public.calificaciones_tributarias
FOR INSERT
TO authenticated
WITH CHECK (
    (
        es_local = TRUE 
        AND id_corredor_propietario = public.obtener_corredor_usuario()
    )
    OR
    (
        es_local = FALSE 
        AND public.es_admin_nuam()
    )
);

-- Actualización (UPDATE):
-- - Corredor: Solo puede actualizar sus propias calificaciones locales.
-- - Admin nuam: Puede actualizar calificaciones oficiales.
CREATE POLICY "rls_calificaciones_update"
ON public.calificaciones_tributarias
FOR UPDATE
TO authenticated
USING (
    (es_local = TRUE AND id_corredor_propietario = public.obtener_corredor_usuario())
    OR
    (es_local = FALSE AND public.es_admin_nuam())
)
WITH CHECK (
    (es_local = TRUE AND id_corredor_propietario = public.obtener_corredor_usuario())
    OR
    (es_local = FALSE AND public.es_admin_nuam())
);

-- Eliminación (DELETE):
-- Solo administradores de nuam pueden borrar registros (para mantener integridad referencial).
CREATE POLICY "rls_calificaciones_delete"
ON public.calificaciones_tributarias
FOR DELETE
TO authenticated
USING (public.es_admin_nuam());

-- ============================================================================
-- 4. POLÍTICAS RLS PARA: auditoria_calificaciones (INALTERABILIDAD DECRETO N° 7)
-- ============================================================================

-- Lectura (SELECT):
-- Solo auditores y administradores de nuam pueden consultar la bitácora.
CREATE POLICY "rls_auditoria_select"
ON public.auditoria_calificaciones
FOR SELECT
TO authenticated
USING (public.es_auditor() OR public.es_admin_nuam());

-- Bloqueo absoluto de manipulación directa vía API/SDK:
-- Nadie puede insertar, actualizar o borrar directamente en auditoria_calificaciones.
-- La inserción es gestionada exclusivamente por triggers en PostgreSQL (SECURITY DEFINER).
CREATE POLICY "rls_auditoria_insert_deny"
ON public.auditoria_calificaciones
FOR INSERT
TO authenticated
WITH CHECK (FALSE);

CREATE POLICY "rls_auditoria_update_deny"
ON public.auditoria_calificaciones
FOR UPDATE
TO authenticated
USING (FALSE);

CREATE POLICY "rls_auditoria_delete_deny"
ON public.auditoria_calificaciones
FOR DELETE
TO authenticated
USING (FALSE);

-- ============================================================================
-- 5. POLÍTICAS RLS PARA: corredores y perfiles_usuarios
-- ============================================================================
CREATE POLICY "rls_corredores_select"
ON public.corredores
FOR SELECT
TO authenticated
USING (TRUE);

CREATE POLICY "rls_perfiles_select"
ON public.perfiles_usuarios
FOR SELECT
TO authenticated
USING (id = auth.uid() OR public.es_admin_nuam() OR public.es_auditor());
