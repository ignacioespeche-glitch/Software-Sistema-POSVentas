import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import {
  PlayCircle,
  Lock,
  ArrowUpRight,
  Film,
  Clock,
  Layers,
  Gauge,
  X
} from 'lucide-react';

interface CursoSaaS {
  id: string;
  titulo: string;
  descripcion: string | null;
  modulo: string;
  rubro_categoria?: string | null;
  para_todos_los_locales?: boolean | null;
  duracion_texto: string | null;
  video_url: string;
  orden: number;
}

const VELOCIDADES = [1, 1.25, 1.5, 2];

export const CursosView = () => {
  const { empresa } = useAuth();

  const planTier = (empresa as any)?.plan_tier || 'base';
  const tieneCursos =
    Boolean((empresa as any)?.modulo_cursos) ||
    planTier === 'pro' ||
    planTier === 'multisucursal';
  const libreEleccion =
    Boolean((empresa as any)?.cursos_libre_eleccion) ||
    planTier === 'multisucursal';
  const rubroEmpresa = ((empresa as any)?.rubro_categoria || 'indumentaria').toLowerCase();

  const [cursos, setCursos] = useState<CursoSaaS[]>([]);
  const [cargando, setCargando] = useState(true);
  const [moduloFiltro, setModuloFiltro] = useState<string>('todos');
  const [cursoActivo, setCursoActivo] = useState<CursoSaaS | null>(null);
  const [velocidad, setVelocidad] = useState<number>(1);
  const [mostrarAvisoUpgrade, setMostrarAvisoUpgrade] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const cargarCursos = async () => {
      if (!empresa?.id || !tieneCursos) {
        setCargando(false);
        return;
      }

      setCargando(true);

      const { data: todosCursos } = await supabase
        .from('saas_cursos')
        .select('*')
        .eq('activo', true)
        .order('orden', { ascending: true })
        .order('created_at', { ascending: false });

      let lista = ((todosCursos as CursoSaaS[]) || []).filter((c) => {
        const rubroCurso = (c.rubro_categoria || 'indumentaria').toLowerCase();
        return rubroCurso === 'general' || rubroCurso === rubroEmpresa;
      });

      if (!libreEleccion) {
        const { data: asignados } = await supabase
          .from('saas_cursos_asignados')
          .select('curso_id')
          .eq('empresa_id', empresa.id);

        const idsAsignados = new Set((asignados || []).map((a: any) => a.curso_id));
        const filtradosPro = lista.filter(
          (c) => Boolean(c.para_todos_los_locales) || idsAsignados.has(c.id)
        );
        lista = filtradosPro.length > 0 ? filtradosPro : lista;
      }

      setCursos(lista);
      if (lista.length > 0) {
        setCursoActivo((prev) => {
          if (prev && lista.some((item) => item.id === prev.id)) return prev;
          return lista[0];
        });
      } else {
        setCursoActivo(null);
      }
      setCargando(false);
    };

    cargarCursos();
  }, [empresa?.id, tieneCursos, libreEleccion, rubroEmpresa]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = velocidad;
    }
  }, [velocidad, cursoActivo]);

  if (!tieneCursos) {
    return (
      <div className="max-w-3xl mx-auto p-4 md:p-8 min-h-[75vh] flex items-center justify-center">
        <div className="w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-10 text-center space-y-6 shadow-2xl">
          <div className="w-20 h-20 rounded-3xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center mx-auto">
            <Lock className="w-10 h-10 text-sky-400" />
          </div>

          <div className="space-y-2 max-w-xl mx-auto">
            <span className="inline-block text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30">
              Disponible en Plan Pro y Plan Multisucursal
            </span>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              ¿Querés desbloquear los videos y tener capacitaciones gratis para tu equipo?
            </h1>
            <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
              Accedé a tutoriales en video paso a paso dentro de <strong>GEMI Academy</strong> para capacitar a tus empleados y resolver dudas al instante. Cambiá a un plan superior para habilitarlos.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-2xl mx-auto text-xs">
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-1">
              <p className="font-black text-white">Videos por rubro</p>
              <p className="text-slate-400 leading-relaxed">
                Capacitaciones pensadas para el flujo real de tu negocio.
              </p>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-1">
              <p className="font-black text-white">Sin salir de GEMI</p>
              <p className="text-slate-400 leading-relaxed">
                Reproductor directo con pantalla completa, volumen y control de velocidad.
              </p>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-1">
              <p className="font-black text-white">Equipo autónomo</p>
              <p className="text-slate-400 leading-relaxed">
                Tu equipo aprende caja, ventas, stock y cambios rápido y sin trabas.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setMostrarAvisoUpgrade(true)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs md:text-sm uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-sky-500/15"
            >
              Cambiar a plan superior
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <p className="text-[11px] text-slate-500">
              Disponible en <strong>Plan Pro</strong> y <strong>Plan Multisucursal</strong>.
            </p>
          </div>
        </div>

        {mostrarAvisoUpgrade && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 text-left shadow-2xl">
              <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-400">
                    Planes Superiores
                  </span>
                  <h3 className="text-base font-black text-white mt-0.5">
                    Pasá a Plan Pro o Plan Multisucursal
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMostrarAvisoUpgrade(false)}
                  className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Tu comercio está en el <strong>Plan Base</strong>. Podés cambiar a un plan superior (<strong>Pro</strong> o <strong>Multisucursal</strong>) para desbloquear los cursos y capacitaciones en video.
              </p>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setMostrarAvisoUpgrade(false)}
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const modulos = ['todos', ...Array.from(new Set(cursos.map((c) => c.modulo).filter(Boolean)))];
  const cursosFiltrados =
    moduloFiltro === 'todos' ? cursos : cursos.filter((c) => c.modulo === moduloFiltro);

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Film className="w-6 h-6 text-sky-400" />
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white">
              GEMI Academy · Cursos & Videos
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {libreEleccion
              ? 'Acceso libre a toda la biblioteca de capacitación de tu rubro.'
              : 'Capacitaciones habilitadas para tu equipo en GEMI.'}
          </p>
        </div>

        <span className="self-start sm:self-auto text-[11px] font-black uppercase px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30 capitalize">
          {rubroEmpresa} · {libreEleccion ? 'Plan Multisucursal' : 'Plan Pro'}
        </span>
      </div>

      {modulos.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {modulos.map((mod) => (
            <button
              key={mod}
              type="button"
              onClick={() => setModuloFiltro(mod)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer capitalize ${
                moduloFiltro === mod
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              {mod === 'todos' ? 'Todos los módulos' : mod}
            </button>
          ))}
        </div>
      )}

      {cargando ? (
        <div className="py-16 text-center text-xs text-slate-400">Cargando videos de capacitación...</div>
      ) : cursosFiltrados.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
          Todavía no hay videos publicados para tu rubro.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden space-y-4">
            {cursoActivo && (
              <>
                <div className="bg-black aspect-video w-full">
                  <video
                    ref={videoRef}
                    key={cursoActivo.id}
                    src={cursoActivo.video_url}
                    controls
                    controlsList="nodownload"
                    playsInline
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30">
                        {cursoActivo.modulo}
                      </span>
                      {cursoActivo.duracion_texto && (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Clock className="w-3.5 h-3.5" /> {cursoActivo.duracion_texto}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-xl text-xs">
                      <Gauge className="w-3.5 h-3.5 text-sky-400" />
                      <span className="text-slate-400 font-semibold mr-1">Velocidad:</span>
                      {VELOCIDADES.map((vel) => (
                        <button
                          key={vel}
                          type="button"
                          onClick={() => setVelocidad(vel)}
                          className={`px-2 py-0.5 rounded-lg font-mono font-bold cursor-pointer transition-colors ${
                            velocidad === vel
                              ? 'bg-sky-500 text-slate-950'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {vel}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <h2 className="text-lg font-black text-white">{cursoActivo.titulo}</h2>
                  {cursoActivo.descripcion && (
                    <p className="text-xs text-slate-300 leading-relaxed">{cursoActivo.descripcion}</p>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5 px-1">
              <Layers className="w-4 h-4 text-sky-400" />
              Videos Disponibles ({cursosFiltrados.length})
            </h3>

            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {cursosFiltrados.map((curso, idx) => {
                const activo = cursoActivo?.id === curso.id;
                return (
                  <button
                    key={curso.id}
                    type="button"
                    onClick={() => setCursoActivo(curso)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                      activo
                        ? 'bg-sky-500/15 border-sky-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <PlayCircle
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        activo ? 'text-sky-400' : 'text-slate-500'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-mono uppercase text-slate-500 block">
                        #{idx + 1} · {curso.modulo} {curso.duracion_texto ? `· ${curso.duracion_texto}` : ''}
                      </span>
                      <p className="text-xs font-bold text-white leading-snug mt-0.5">
                        {curso.titulo}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};