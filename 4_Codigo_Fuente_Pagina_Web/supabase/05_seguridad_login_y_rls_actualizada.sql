-- ============================================================================
-- PROYECTO INTEGRADO (TIHI43) - INACAP SEDE SANTIAGO SUR
-- ARCHIVO 5: SEGURIDAD EN PRODUCCIÓN APLICADA EN SUPABASE CLOUD (PROYECTNUAM)
-- INCLUYE: ESQUEMA PRIVADO, TRIGGERS DE AUDITORÍA Y RLS PARA LOGIN REAL (JWT)
-- ============================================================================

-- 1. Ajustes de columnas para perfil de usuario e IP de auditoría
ALTER TABLE public.perfiles_usuarios ADD COLUMN IF NOT EXISTS email VARCHAR(150);
ALTER TABLE public.auditoria_calificaciones ADD COLUMN IF NOT EXISTS direccion_ip VARCHAR(45);

-- 2. Esquema privado para funciones de seguridad (no expuesto en la API REST)
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.obtener_corredor_usuario()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT id_corredor
    FROM public.perfiles_usuarios
    WHERE id = (SELECT auth.uid())
    LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION private.obtener_rol_usuario()
RETURNS VARCHAR
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT rol
    FROM public.perfiles_usuarios
    WHERE id = (SELECT auth.uid())
    LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.obtener_corredor_usuario() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.obtener_rol_usuario() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.obtener_corredor_usuario() TO authenticated;
GRANT EXECUTE ON FUNCTION private.obtener_rol_usuario() TO authenticated;

-- 3. Trigger inalterable de auditoría (Decreto N° 7 y Ley N° 21.663)
CREATE OR REPLACE FUNCTION private.fn_auditar_calificaciones()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_usuario_id VARCHAR(100);
    v_llave VARCHAR(150);
    v_valores_ant JSONB := NULL;
    v_valores_nue JSONB := NULL;
    v_ip VARCHAR(45);
BEGIN
    v_usuario_id := COALESCE(
        (SELECT auth.uid())::TEXT,
        CASE WHEN TG_OP = 'DELETE' THEN OLD.creado_por ELSE NEW.creado_por END,
        'SYSTEM'
    );

    BEGIN
        v_ip := COALESCE(
            NULLIF(SPLIT_PART(COALESCE(current_setting('request.headers', true)::jsonb->>'x-forwarded-for', ''), ',', 1), ''),
            'Supabase Gateway'
        );
    EXCEPTION WHEN OTHERS THEN
        v_ip := 'Supabase Gateway';
    END;

    IF (TG_OP = 'INSERT') THEN
        v_llave := NEW.ejercicio_comercial || '-' || NEW.mercado || '-' || NEW.instrumento || '-' || NEW.secuencia_evento;
        v_valores_nue := to_jsonb(NEW);
        INSERT INTO public.auditoria_calificaciones (
            id_calificacion, usuario_id, accion, llave_negocio, valores_anteriores, valores_nuevos, direccion_ip
        ) VALUES (
            NEW.id_calificacion, v_usuario_id, 'INSERT', v_llave, NULL, v_valores_nue, LEFT(v_ip, 45)
        );
        RETURN NEW;
    ELSIF (TG_OP = 'UPDATE') THEN
        v_llave := NEW.ejercicio_comercial || '-' || NEW.mercado || '-' || NEW.instrumento || '-' || NEW.secuencia_evento;
        v_valores_ant := to_jsonb(OLD);
        v_valores_nue := to_jsonb(NEW);
        INSERT INTO public.auditoria_calificaciones (
            id_calificacion, usuario_id, accion, llave_negocio, valores_anteriores, valores_nuevos, direccion_ip
        ) VALUES (
            NEW.id_calificacion, v_usuario_id, 'UPDATE', v_llave, v_valores_ant, v_valores_nue, LEFT(v_ip, 45)
        );
        RETURN NEW;
    ELSIF (TG_OP = 'DELETE') THEN
        v_llave := OLD.ejercicio_comercial || '-' || OLD.mercado || '-' || OLD.instrumento || '-' || OLD.secuencia_evento;
        v_valores_ant := to_jsonb(OLD);
        INSERT INTO public.auditoria_calificaciones (
            id_calificacion, usuario_id, accion, llave_negocio, valores_anteriores, valores_nuevos, direccion_ip
        ) VALUES (
            OLD.id_calificacion, v_usuario_id, 'DELETE', v_llave, v_valores_ant, NULL, LEFT(v_ip, 45)
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER trg_auditar_calificaciones
AFTER INSERT OR UPDATE OR DELETE ON public.calificaciones_tributarias
FOR EACH ROW
EXECUTE FUNCTION private.fn_auditar_calificaciones();

-- 4. Principio de mínimo privilegio (sin acceso anónimo a datos tributarios)
REVOKE ALL ON public.calificaciones_tributarias FROM anon, PUBLIC;
REVOKE ALL ON public.auditoria_calificaciones FROM anon, PUBLIC;
REVOKE ALL ON public.perfiles_usuarios FROM anon, PUBLIC;
REVOKE ALL ON public.corredores FROM anon, PUBLIC;

GRANT SELECT ON public.corredores TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.perfiles_usuarios TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calificaciones_tributarias TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.calificaciones_tributarias_id_calificacion_seq TO authenticated;
GRANT SELECT ON public.auditoria_calificaciones TO authenticated;

-- 5. Activación de Seguridad a Nivel de Fila (RLS) en todas las tablas
ALTER TABLE public.corredores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles_usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calificaciones_tributarias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auditoria_calificaciones ENABLE ROW LEVEL SECURITY;

-- Políticas de Corredores (catálogo activo)
CREATE POLICY "rls_corredores_select"
ON public.corredores FOR SELECT TO anon, authenticated
USING (activo = TRUE);

-- Políticas de Perfiles (impide auto-asignarse ADMIN_NUAM o AUDITOR)
CREATE POLICY "rls_perfiles_select"
ON public.perfiles_usuarios FOR SELECT TO authenticated
USING (
    id = (SELECT auth.uid())
    OR (SELECT private.obtener_rol_usuario()) IN ('ADMIN_NUAM', 'AUDITOR')
);

CREATE POLICY "rls_perfiles_insert"
ON public.perfiles_usuarios FOR INSERT TO authenticated
WITH CHECK (
    id = (SELECT auth.uid())
    AND rol = 'CORREDOR'
    AND id_corredor IS NOT NULL
);

CREATE POLICY "rls_perfiles_update"
ON public.perfiles_usuarios FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (
    id = (SELECT auth.uid())
    AND rol = (SELECT private.obtener_rol_usuario())
    AND id_corredor IS NOT DISTINCT FROM (SELECT private.obtener_corredor_usuario())
);

-- Políticas de Calificaciones Tributarias (Aislamiento Multi-Tenant)
CREATE POLICY "rls_calificaciones_select"
ON public.calificaciones_tributarias FOR SELECT TO authenticated
USING (
    es_local = FALSE
    OR id_corredor_propietario = (SELECT private.obtener_corredor_usuario())
    OR (SELECT private.obtener_rol_usuario()) IN ('ADMIN_NUAM', 'AUDITOR')
);

CREATE POLICY "rls_calificaciones_insert"
ON public.calificaciones_tributarias FOR INSERT TO authenticated
WITH CHECK (
    (es_local = TRUE AND id_corredor_propietario = (SELECT private.obtener_corredor_usuario()) AND (SELECT private.obtener_rol_usuario()) = 'CORREDOR')
    OR
    (es_local = FALSE AND id_corredor_propietario IS NULL AND (SELECT private.obtener_rol_usuario()) = 'ADMIN_NUAM')
);

CREATE POLICY "rls_calificaciones_update"
ON public.calificaciones_tributarias FOR UPDATE TO authenticated
USING (
    (es_local = TRUE AND id_corredor_propietario = (SELECT private.obtener_corredor_usuario()) AND (SELECT private.obtener_rol_usuario()) = 'CORREDOR')
    OR
    (es_local = FALSE AND (SELECT private.obtener_rol_usuario()) = 'ADMIN_NUAM')
)
WITH CHECK (
    (es_local = TRUE AND id_corredor_propietario = (SELECT private.obtener_corredor_usuario()) AND (SELECT private.obtener_rol_usuario()) = 'CORREDOR')
    OR
    (es_local = FALSE AND id_corredor_propietario IS NULL AND (SELECT private.obtener_rol_usuario()) = 'ADMIN_NUAM')
);

CREATE POLICY "rls_calificaciones_delete"
ON public.calificaciones_tributarias FOR DELETE TO authenticated
USING ((SELECT private.obtener_rol_usuario()) = 'ADMIN_NUAM');

-- Políticas de Auditoría (Inalterable Decreto N° 7)
CREATE POLICY "rls_auditoria_select"
ON public.auditoria_calificaciones FOR SELECT TO authenticated
USING ((SELECT private.obtener_rol_usuario()) IN ('AUDITOR', 'ADMIN_NUAM'));

CREATE POLICY "rls_auditoria_insert_deny"
ON public.auditoria_calificaciones FOR INSERT TO authenticated
WITH CHECK (FALSE);

CREATE POLICY "rls_auditoria_update_deny"
ON public.auditoria_calificaciones FOR UPDATE TO authenticated
USING (FALSE);

CREATE POLICY "rls_auditoria_delete_deny"
ON public.auditoria_calificaciones FOR DELETE TO authenticated
USING (FALSE);

CREATE INDEX IF NOT EXISTS idx_perfiles_id_corredor ON public.perfiles_usuarios(id_corredor);
