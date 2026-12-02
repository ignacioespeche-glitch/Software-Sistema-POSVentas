import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { playGemiSound } from '../lib/sound';

interface OpcionesSonidoTareas {
  empresaId?: string | null;
  sucursalId?: string | null;
  tabla?: string;
}

export const useSonidoTareas = ({
  empresaId,
  sucursalId,
  tabla = 'tareas'
}: OpcionesSonidoTareas) => {
  useEffect(() => {
    if (!empresaId) return;

    const canal = supabase
      .channel(`gemi-sonido-tareas-${empresaId}-${sucursalId || 'todas'}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: tabla,
          filter: `empresa_id=eq.${empresaId}`
        },
        (payload) => {
          const nuevaTarea = payload.new as { sucursal_id?: string | null };
          if (sucursalId && nuevaTarea?.sucursal_id && nuevaTarea.sucursal_id !== sucursalId) {
            return;
          }
          playGemiSound('tarea');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [empresaId, sucursalId, tabla]);
};