-- ============================================================================
-- PROYECTO INTEGRADO (TIHI43) - INACAP SEDE SANTIAGO SUR
-- ARCHIVO 3: TRIGGERS AUTOMÁTICOS DE AUDITORÍA INALTERABLE
-- CUMPLIMIENTO: DECRETO N° 7 Y LEY N° 21.663 (CIBERSEGURIDAD FINANCIERA)
-- ============================================================================

-- Función Trigger que captura y serializa eventos transaccionales en JSONB
CREATE OR REPLACE FUNCTION public.fn_auditar_calificaciones()
RETURNS TRIGGER AS $$
DECLARE
    v_usuario_id UUID;
    v_llave VARCHAR(150);
    v_valores_ant JSONB := NULL;
    v_valores_nue JSONB := NULL;
BEGIN
    -- Capturar el usuario autenticado desde el contexto de Supabase
    v_usuario_id := auth.uid();

    IF (TG_OP = 'INSERT') THEN
        v_llave := NEW.ejercicio_comercial || '-' || NEW.mercado || '-' || NEW.instrumento || '-' || NEW.secuencia_evento;
        v_valores_nue := to_jsonb(NEW);
        
        INSERT INTO public.auditoria_calificaciones (
            id_calificacion, usuario_id, accion, llave_negocio, valores_anteriores, valores_nuevos
        ) VALUES (
            NEW.id_calificacion, v_usuario_id, 'INSERT', v_llave, NULL, v_valores_nue
        );
        RETURN NEW;

    ELSIF (TG_OP = 'UPDATE') THEN
        v_llave := NEW.ejercicio_comercial || '-' || NEW.mercado || '-' || NEW.instrumento || '-' || NEW.secuencia_evento;
        v_valores_ant := to_jsonb(OLD);
        v_valores_nue := to_jsonb(NEW);
        
        INSERT INTO public.auditoria_calificaciones (
            id_calificacion, usuario_id, accion, llave_negocio, valores_anteriores, valores_nuevos
        ) VALUES (
            NEW.id_calificacion, v_usuario_id, 'UPDATE', v_llave, v_valores_ant, v_valores_nue
        );
        RETURN NEW;

    ELSIF (TG_OP = 'DELETE') THEN
        v_llave := OLD.ejercicio_comercial || '-' || OLD.mercado || '-' || OLD.instrumento || '-' || OLD.secuencia_evento;
        v_valores_ant := to_jsonb(OLD);
        
        INSERT INTO public.auditoria_calificaciones (
            id_calificacion, usuario_id, accion, llave_negocio, valores_anteriores, valores_nuevos
        ) VALUES (
            OLD.id_calificacion, v_usuario_id, 'DELETE', v_llave, v_valores_ant, NULL
        );
        RETURN OLD;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger asociado a la tabla calificaciones_tributarias
DROP TRIGGER IF EXISTS trg_auditar_calificaciones ON public.calificaciones_tributarias;
CREATE TRIGGER trg_auditar_calificaciones
AFTER INSERT OR UPDATE OR DELETE ON public.calificaciones_tributarias
FOR EACH ROW
EXECUTE FUNCTION public.fn_auditar_calificaciones();
