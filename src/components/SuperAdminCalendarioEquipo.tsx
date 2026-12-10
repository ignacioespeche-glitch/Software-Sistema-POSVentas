import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ImportadorAgendaJsonModal } from './ImportadorAgendaJsonModal';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Clock,
  MapPin,
  Users,
  FileJson
} from 'lucide-react';

export const EMAILS_CALENDARIO_EQUIPO = [
  'igna03espeche@gmail.com',
  'giuliimicarelli1@gmail.com',
  'gimenezjuan2468@gmail.com'
] as const;

const INTEGRANTES = [
  { email: 'igna03espeche@gmail.com', nombre: 'Igna', badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40', dot: 'bg-sky-400' },
  { email: 'giuliimicarelli1@gmail.com', nombre: 'Giuli', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', dot: 'bg-emerald-400' },
  { email: 'gimenezjuan2468@gmail.com', nombre: 'Juan', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40', dot: 'bg-amber-400' }
] as const;

const CATEGORIAS_EQUIPO = [
  { id: 'atender_local', label: 'Atender Local', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  { id: 'visita_cliente', label: 'Visita / Demo Cliente', color: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  { id: 'desarrollo_mejoras', label: 'Desarrollo / Mejoras', color: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
  { id: 'contenido_marketing', label: 'Contenido / Reels', color: 'bg-pink-500/15 text-pink-300 border-pink-500/30' },
  { id: 'proveedores_logistica', label: 'Proveedores / Logística', color: 'bg-orange-500/15 text-orange-300 border-orange-500/30' },
  { id: 'evento_personal', label: 'Evento Personal', color: 'bg-slate-700/60 text-slate-200 border-slate-600' }
] as const;

const DIAS_CORTO = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MESES_NOMBRE = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

interface EventoEquipo {
  id: string;
  fecha: string;
  hora: string | null;
  titulo: string;
  categoria: string;
  responsable_email: string;
  responsable_nombre: string;
  local_o_cliente: string | null;
  notas: string | null;
  completado: boolean;
}

interface Props {
  usuarioEmail: string;
}

const formatearFechaISO = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const SuperAdminCalendarioEquipo = ({ usuarioEmail }: Props) => {
  const emailNormalizado = usuarioEmail.toLowerCase().trim();
  const autorizado = EMAILS_CALENDARIO_EQUIPO.includes(emailNormalizado as any);

  const hoy = new Date();
  const [mesActual, setMesActual] = useState(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string>(formatearFechaISO(hoy));
  const [eventos, setEventos] = useState<EventoEquipo[]>([]);
  const [filtroResponsable, setFiltroResponsable] = useState<string>('todos');
  const [cargando, setCargando] = useState(true);
  const [modalImportarJsonAbierto, setModalImportarJsonAbierto] = useState(false);

  // Formulario de nuevo evento
  const yoMismo = INTEGRANTES.find((i) => i.email === emailNormalizado) || INTEGRANTES[0];
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<string>('atender_local');
  const [responsableEmail, setResponsableEmail] = useState<string>(yoMismo.email);
  const [hora, setHora] = useState('');
  const [localOCliente, setLocalOCliente] = useState('');
  const [notas, setNotas] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargarEventos = async () => {
    const { data, error } = await supabase
      .from('saas_calendario_equipo')
      .select('*')
      .order('fecha', { ascending: true })
      .order('hora', { ascending: true });

    if (!error && data) {
      setEventos(data as EventoEquipo[]);
    }
    setCargando(false);
  };

  useEffect(() => {
    if (!autorizado) return;
    cargarEventos();

    const canal = supabase
      .channel('gemi-calendario-equipo-rt')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'saas_calendario_equipo' },
        () => {
          cargarEventos();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [autorizado]);

  if (!autorizado) return null;

  const handleCrearEvento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !fechaSeleccionada) return;

    setGuardando(true);
    const respObj = INTEGRANTES.find((i) => i.email === responsableEmail) || yoMismo;

    const { error } = await supabase.from('saas_calendario_equipo').insert({
      fecha: fechaSeleccionada,
      hora: hora.trim() || null,
      titulo: titulo.trim(),
      categoria,
      responsable_email: respObj.email,
      responsable_nombre: respObj.nombre,
      local_o_cliente: localOCliente.trim() || null,
      notas: notas.trim() || null,
      completado: false
    });

    setGuardando(false);

    if (error) {
      alert('Error guardando evento: ' + error.message);
      return;
    }

    setTitulo('');
    setHora('');
    setLocalOCliente('');
    setNotas('');
    cargarEventos();
  };

  const handleToggleCompletado = async (ev: EventoEquipo) => {
    await supabase
      .from('saas_calendario_equipo')
      .update({ completado: !ev.completado })
      .eq('id', ev.id);
    cargarEventos();
  };

  const handleEliminarEvento = async (id: string) => {
    await supabase.from('saas_calendario_equipo').delete().eq('id', id);
    cargarEventos();
  };

  const eventosFiltrados = eventos.filter((ev) =>
    filtroResponsable === 'todos' ? true : ev.responsable_email === filtroResponsable
  );

  // Construcción de grilla mensual (lunes a domingo)
  const anio = mesActual.getFullYear();
  const mes = mesActual.getMonth();
  const primerDiaMes = new Date(anio, mes, 1);
  const ultimoDiaMes = new Date(anio, mes + 1, 0);
  const offsetLunes = (primerDiaMes.getDay() + 6) % 7;
  const totalDiasMes = ultimoDiaMes.getDate();

  const celdasCalendario: (Date | null)[] = [];
  for (let i = 0; i < offsetLunes; i++) celdasCalendario.push(null);
  for (let d = 1; d <= totalDiasMes; d++) celdasCalendario.push(new Date(anio, mes, d));
  while (celdasCalendario.length % 7 !== 0) celdasCalendario.push(null);

  const eventosDelDia = eventosFiltrados.filter((ev) => ev.fecha === fechaSeleccionada);
  const hoyISO = formatearFechaISO(new Date());

  return (
    <div className="space-y-5">
      {/* Encabezado, filtro por integrante e importador JSON */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-sky-400" />
            Agenda & Calendario Interno del Equipo (Tiempo Real)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Compartido exclusivamente entre <strong>Igna</strong>, <strong>Giuli</strong> y <strong>Juan</strong>. Cada cambio se sincroniza al instante.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-400 mr-1 inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> Ver:
          </span>
          <button
            type="button"
            onClick={() => setFiltroResponsable('todos')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              filtroResponsable === 'todos'
                ? 'bg-sky-500 text-slate-950 border-sky-400'
                : 'bg-slate-950 text-slate-300 border-slate-800'
            }`}
          >
            Los 3
          </button>
          {INTEGRANTES.map((int) => (
            <button
              key={int.email}
              type="button"
              onClick={() => setFiltroResponsable(int.email)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer inline-flex items-center gap-1.5 ${
                filtroResponsable === int.email
                  ? int.badge
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${int.dot}`} />
              {int.nombre}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setModalImportarJsonAbierto(true)}
            className="ml-1 px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <FileJson className="w-3.5 h-3.5 text-sky-400" />
            Importar JSON
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Grilla Mensual */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMesActual(new Date(anio, mes - 1, 1))}
              className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-center">
              <h3 className="font-black text-base text-white uppercase tracking-wide">
                {MESES_NOMBRE[mes]} {anio}
              </h3>
              <button
                type="button"
                onClick={() => {
                  const ahora = new Date();
                  setMesActual(new Date(ahora.getFullYear(), ahora.getMonth(), 1));
                  setFechaSeleccionada(formatearFechaISO(ahora));
                }}
                className="text-[11px] text-sky-400 hover:underline font-bold cursor-pointer"
              >
                Ir a hoy
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMesActual(new Date(anio, mes + 1, 1))}
              className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-black uppercase text-slate-500">
            {DIAS_CORTO.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {celdasCalendario.map((fechaCelda, idx) => {
              if (!fechaCelda) {
                return <div key={idx} className="h-20 rounded-xl bg-slate-950/30" />;
              }

              const iso = formatearFechaISO(fechaCelda);
              const seleccionada = iso === fechaSeleccionada;
              const esHoy = iso === hoyISO;
              const evsDia = eventosFiltrados.filter((e) => e.fecha === iso);

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setFechaSeleccionada(iso)}
                  className={`h-20 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer overflow-hidden ${
                    seleccionada
                      ? 'bg-sky-500/15 border-sky-400 ring-1 ring-sky-400'
                      : esHoy
                      ? 'bg-slate-950 border-emerald-500/50'
                      : 'bg-slate-950/80 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <span
                    className={`text-xs font-black ${
                      seleccionada
                        ? 'text-sky-300'
                        : esHoy
                        ? 'text-emerald-400'
                        : 'text-slate-300'
                    }`}
                  >
                    {fechaCelda.getDate()}
                  </span>

                  <div className="space-y-0.5 w-full">
                    {evsDia.slice(0, 2).map((ev) => {
                      const intObj = INTEGRANTES.find((i) => i.email === ev.responsable_email);
                      return (
                        <div
                          key={ev.id}
                          className={`text-[9px] font-bold px-1 py-0.2 rounded truncate flex items-center gap-1 ${
                            ev.completado ? 'opacity-50 line-through bg-slate-800 text-slate-400' : 'bg-slate-900 text-slate-200'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${intObj?.dot || 'bg-sky-400'}`} />
                          <span className="truncate">{ev.titulo}</span>
                        </div>
                      );
                    })}
                    {evsDia.length > 2 && (
                      <span className="block text-[9px] font-bold text-sky-400 pl-1">
                        +{evsDia.length - 2} más
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detalle del día + Formulario de alta */}
        <div className="lg:col-span-5 space-y-4">
          <form
            onSubmit={handleCrearEvento}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="font-black text-sm text-white">
                Agendar para el {fechaSeleccionada.split('-').reverse().join('/')}
              </h3>
              <span className="text-[11px] font-bold text-sky-400">Sincronizado</span>
            </div>

            <div>
              <label className="block font-bold text-slate-400 mb-1">Título / Actividad *</label>
              <input
                type="text"
                required
                placeholder="Ej. Cubrir turno tarde Aspen Ciudad / Visita local"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-400 mb-1">Sección / Tipo</label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
                >
                  {CATEGORIAS_EQUIPO.map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-slate-950">
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-400 mb-1">Responsable</label>
                <select
                  value={responsableEmail}
                  onChange={(e) => setResponsableEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white cursor-pointer"
                >
                  {INTEGRANTES.map((int) => (
                    <option key={int.email} value={int.email} className="bg-slate-950">
                      {int.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-400 mb-1">Horario (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ej. 17:00 a 21:00"
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-400 mb-1">Local / Cliente</label>
                <input
                  type="text"
                  placeholder="Ej. Aspen San Martín"
                  value={localOCliente}
                  onChange={(e) => setLocalOCliente(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-400 mb-1">Notas (Opcional)</label>
              <input
                type="text"
                placeholder="Detalle rápido para el equipo..."
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <button
              type="submit"
              disabled={guardando}
              className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-black py-2.5 rounded-xl text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {guardando ? 'Guardando...' : 'Agregar al Calendario'}
            </button>
          </form>

          {/* Listado del día seleccionado */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h4 className="font-black text-xs uppercase tracking-wider text-slate-400">
              Actividades del {fechaSeleccionada.split('-').reverse().join('/')} ({eventosDelDia.length})
            </h4>

            {cargando ? (
              <p className="text-xs text-slate-500 py-4 text-center">Cargando agenda...</p>
            ) : eventosDelDia.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-950 border border-slate-800/80 rounded-xl p-4 text-center">
                No hay eventos cargados para este día.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {eventosDelDia.map((ev) => {
                  const catObj =
                    CATEGORIAS_EQUIPO.find((c) => c.id === ev.categoria) || CATEGORIAS_EQUIPO[5];
                  const intObj =
                    INTEGRANTES.find((i) => i.email === ev.responsable_email) || INTEGRANTES[0];

                  return (
                    <div
                      key={ev.id}
                      className={`bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-start justify-between gap-2.5 ${
                        ev.completado ? 'opacity-60' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleCompletado(ev)}
                        className="mt-0.5 text-slate-400 hover:text-emerald-400 cursor-pointer shrink-0"
                        title={ev.completado ? 'Marcar como pendiente' : 'Marcar como completado'}
                      >
                        {ev.completado ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${intObj.badge}`}>
                            {ev.responsable_nombre}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${catObj.color}`}>
                            {catObj.label}
                          </span>
                        </div>

                        <p
                          className={`text-xs font-bold text-white ${
                            ev.completado ? 'line-through text-slate-400' : ''
                          }`}
                        >
                          {ev.titulo}
                        </p>

                        <div className="flex flex-wrap gap-3 text-[11px] text-slate-400">
                          {ev.hora && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-sky-400" /> {ev.hora}
                            </span>
                          )}
                          {ev.local_o_cliente && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-amber-400" /> {ev.local_o_cliente}
                            </span>
                          )}
                        </div>

                        {ev.notas && <p className="text-[11px] text-slate-400 italic">{ev.notas}</p>}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleEliminarEvento(ev.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg cursor-pointer shrink-0"
                        title="Eliminar evento"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <ImportadorAgendaJsonModal
        isOpen={modalImportarJsonAbierto}
        onClose={() => setModalImportarJsonAbierto(false)}
        onImportado={cargarEventos}
      />
    </div>
  );
};