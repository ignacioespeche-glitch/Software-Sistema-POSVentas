import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Inbox,
  MessageCircle,
  CheckCircle2,
  Clock,
  Archive,
  Trash2,
  RefreshCw,
  Store,
  Sparkles
} from 'lucide-react';

interface ConsultaExterna {
  id: string;
  created_at: string;
  nombre: string;
  contacto: string | null;
  rubro: string;
  plan_interes: string | null;
  mensaje: string;
  origen: string;
  estado: 'nueva' | 'contactada' | 'cerrada';
}

export const SuperAdminConsultasExternas = () => {
  const [consultas, setConsultas] = useState<ConsultaExterna[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState<'todas' | 'nueva' | 'contactada' | 'cerrada'>('todas');

  const cargarConsultas = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('consultas_externas')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setConsultas(data as ConsultaExterna[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    cargarConsultas();

    const canal = supabase
      .channel('realtime-consultas-externas')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'consultas_externas' },
        () => {
          cargarConsultas();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, []);

  const cambiarEstado = async (id: string, nuevoEstado: 'nueva' | 'contactada' | 'cerrada') => {
    const { error } = await supabase
      .from('consultas_externas')
      .update({ estado: nuevoEstado })
      .eq('id', id);

    if (!error) {
      setConsultas((prev) =>
        prev.map((c) => (c.id === id ? { ...c, estado: nuevoEstado } : c))
      );
    }
  };

  const eliminarConsulta = async (id: string) => {
    if (!window.confirm('¿Eliminar esta consulta externa?')) return;
    const { error } = await supabase
      .from('consultas_externas')
      .delete()
      .eq('id', id);

    if (!error) {
      setConsultas((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const buildWhatsappDirecto = (consulta: ConsultaExterna) => {
    if (!consulta.contacto) return '';
    const soloNumeros = consulta.contacto.replace(/\D/g, '');
    if (soloNumeros.length < 8) return '';
    const numeroConPais = soloNumeros.startsWith('54') ? soloNumeros : `549${soloNumeros}`;
    const texto = `Hola ${consulta.nombre}! Te escribimos del equipo de GEMI Software por tu consulta sobre ${
      consulta.plan_interes || 'nuestro sistema'
    } para ${consulta.rubro}.`;
    return `https://wa.me/${numeroConPais}?text=${encodeURIComponent(texto)}`;
  };

  const nuevasCount = consultas.filter((c) => c.estado === 'nueva').length;
  const visibles =
    filtroEstado === 'todas'
      ? consultas
      : consultas.filter((c) => c.estado === filtroEstado);

  return (
    <div className="bg-[#1E1E1E] border border-zinc-800 rounded-3xl p-5 sm:p-6 space-y-5">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FF4500]/15 border border-[#FF4500]/30 flex items-center justify-center">
            <Inbox className="w-5 h-5 text-[#FF4500]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white">
                Consultas Externas
              </h2>
              {nuevasCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF4500] text-white text-[11px] font-black">
                  {nuevasCount} {nuevasCount === 1 ? 'nueva' : 'nuevas'}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400">
              Personas interesadas desde la landing pública (fuera de clientes activos de GEMI).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-[#121212] border border-zinc-800 p-1 rounded-xl text-xs font-bold">
            {(
              [
                { id: 'todas', label: `Todas (${consultas.length})` },
                { id: 'nueva', label: `Nuevas (${nuevasCount})` },
                { id: 'contactada', label: 'Contactadas' },
                { id: 'cerrada', label: 'Cerradas' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFiltroEstado(tab.id)}
                className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                  filtroEstado === tab.id
                    ? 'bg-[#FF4500] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={cargarConsultas}
            title="Actualizar lista"
            className="p-2.5 rounded-xl bg-[#121212] hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#FF4500]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Lista de consultas */}
      {loading ? (
        <div className="py-10 text-center text-xs text-zinc-400">
          Cargando consultas externas...
        </div>
      ) : visibles.length === 0 ? (
        <div className="py-10 text-center text-xs text-zinc-400 bg-[#121212] border border-zinc-800/80 rounded-2xl">
          No hay consultas externas en esta categoría todavía.
        </div>
      ) : (
        <div className="space-y-3">
          {visibles.map((item) => {
            const waUrl = buildWhatsappDirecto(item);
            const fecha = new Date(item.created_at).toLocaleString('es-AR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div
                key={item.id}
                className={`bg-[#121212] border rounded-2xl p-4 space-y-3 transition-colors ${
                  item.estado === 'nueva'
                    ? 'border-[#FF4500]/50'
                    : 'border-zinc-800'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-sm text-white">{item.nombre}</span>

                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          item.estado === 'nueva'
                            ? 'bg-[#FF4500]/15 text-[#FF4500] border-[#FF4500]/40'
                            : item.estado === 'contactada'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                        }`}
                      >
                        {item.estado}
                      </span>

                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#1E1E1E] border border-zinc-800 text-zinc-300 inline-flex items-center gap-1">
                        <Store className="w-3 h-3 text-[#FF4500]" /> {item.rubro}
                      </span>

                      {item.plan_interes && (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-300 inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> {item.plan_interes}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-zinc-300">
                      <strong className="text-zinc-400">Contacto:</strong>{' '}
                      <span className="font-mono text-white">{item.contacto || 'Sin dato'}</span>
                    </p>
                  </div>

                  <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {fecha}
                  </span>
                </div>

                <p className="text-xs text-zinc-200 bg-[#1E1E1E] border border-zinc-800/80 rounded-xl p-3 leading-relaxed">
                  {item.mensaje}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => {
                          if (item.estado === 'nueva') cambiarEstado(item.id, 'contactada');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs inline-flex items-center gap-1.5 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Responder por WhatsApp
                      </a>
                    )}

                    {item.estado !== 'contactada' && (
                      <button
                        type="button"
                        onClick={() => cambiarEstado(item.id, 'contactada')}
                        className="px-3 py-1.5 rounded-xl bg-[#1E1E1E] hover:bg-zinc-800 border border-zinc-700 text-emerald-400 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Marcar contactada
                      </button>
                    )}

                    {item.estado !== 'cerrada' && (
                      <button
                        type="button"
                        onClick={() => cambiarEstado(item.id, 'cerrada')}
                        className="px-3 py-1.5 rounded-xl bg-[#1E1E1E] hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" /> Cerrar
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => eliminarConsulta(item.id)}
                    title="Eliminar consulta"
                    className="p-2 rounded-xl bg-[#1E1E1E] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};