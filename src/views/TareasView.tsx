import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  CheckSquare,
  MessageSquare,
  Plus,
  User,
  Calendar,
  Pencil,
  Trash2,
  X,
  MessageCircle,
  ThumbsUp,
  CheckCircle2,
  AlertCircle,
  Sparkles
} from 'lucide-react';

// Helper para obtener fecha local en formato YYYY-MM-DD sin desfase horario
const obtenerFechaOffset = (diasExtra: number) => {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + diasExtra);
  const year = fecha.getFullYear();
  const month = String(fecha.getMonth() + 1).padStart(2, '0');
  const day = String(fecha.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatearFechaAR = (fechaISO: string) => {
  if (!fechaISO) return '';
  const partes = fechaISO.split('-');
  if (partes.length !== 3) return fechaISO;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
};

const normalizarTelefonoAR = (tel: string) => {
  const digitos = tel.replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.startsWith('54')) return digitos;
  return `549${digitos.replace(/^0+/, '')}`;
};

const esTareaDeGemiAi = (descripcion?: string | null) => {
  if (!descripcion) return false;
  return descripcion.includes('[Sugerido por GEMI AI');
};

export const TareasView = () => {
  const { perfil, empresa, sucursalActiva } = useAuth();
  const puedeAsignarTareas =
    perfil?.rol === 'admin' ||
    perfil?.rol === 'encargado' ||
    Boolean((perfil as any)?.es_superadmin);

  const [tabActiva, setTabActiva] = useState<'tareas' | 'novedades'>('tareas');
  const [tareas, setTareas] = useState<any[]>([]);
  const [novedades, setNovedades] = useState<any[]>([]);
  const [equipo, setEquipo] = useState<any[]>([]);

  // Banner de notificación WhatsApp tras asignar tarea
  const [avisoWhatsapp, setAvisoWhatsapp] = useState<{
    responsableNombre: string;
    telefono: string | null;
    titulo: string;
    descripcion: string;
    fechaLimite: string;
    prioridad: string;
  } | null>(null);

  // Modal crear / editar tarea
  const [mostrarModalTarea, setMostrarModalTarea] = useState(false);
  const [tareaEditandoId, setTareaEditandoId] = useState<string | null>(null);
  const [tituloTarea, setTituloTarea] = useState('');
  const [descTarea, setDescTarea] = useState('');
  const [responsableId, setResponsableId] = useState('');
  const [prioridad, setPrioridad] = useState('media');
  const [fechaLimite, setFechaLimite] = useState('');

  // Modal nueva publicacion
  const [mostrarModalPub, setMostrarModalPub] = useState(false);
  const [tituloPub, setTituloPub] = useState('');
  const [contenidoPub, setContenidoPub] = useState('');
  const [categoriaPub, setCategoriaPub] = useState('novedades');

  useEffect(() => {
    if (empresa?.id) {
      cargarDatos();
      if (puedeAsignarTareas) {
        cargarEquipo();
      }
    }
  }, [empresa?.id, puedeAsignarTareas]);

  const cargarEquipo = async () => {
    const { data } = await supabase
      .from('perfiles')
      .select('id, nombre, apellido, rol, telefono_whatsapp')
      .eq('empresa_id', empresa?.id)
      .eq('activo', true);
    if (data) setEquipo(data);
  };

  const cargarDatos = async () => {
    const [resT, resN] = await Promise.all([
      supabase
        .from('tareas_equipo')
        .select('*, perfiles:responsable_id(id, nombre, apellido, telefono_whatsapp), creador:creador_id(nombre)')
        .eq('empresa_id', empresa?.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('publicaciones_equipo')
        .select('*, autor:autor_id(nombre, apellido)')
        .eq('empresa_id', empresa?.id)
        .order('created_at', { ascending: false })
    ]);

    if (resT.data) setTareas(resT.data);
    if (resN.data) setNovedades(resN.data);
  };

  const construirLinkWhatsappTarea = (datos: {
    responsableNombre: string;
    telefono: string;
    titulo: string;
    descripcion?: string | null;
    fechaLimite?: string | null;
    prioridad?: string;
  }) => {
    const telLimpio = normalizarTelefonoAR(datos.telefono);
    const nombreLocal = sucursalActiva?.nombre || empresa?.nombre || 'el local';
    const urlTareas = `${window.location.origin}/tareas`;

    const lineas = [
      `Hola ${datos.responsableNombre}! 👋 Te asignaron una nueva tarea en *GEMI* (${nombreLocal}):`,
      ``,
      `📌 *${datos.titulo}*`,
      datos.descripcion ? `📝 Detalle: ${datos.descripcion}` : null,
      datos.fechaLimite ? `📅 Fecha límite: ${formatearFechaAR(datos.fechaLimite)}` : null,
      datos.prioridad === 'urgente' || datos.prioridad === 'alta'
        ? `🚨 Prioridad: ${datos.prioridad.toUpperCase()}`
        : null,
      ``,
      `Por favor, entrá a la sección *Tareas* y tocá *"Confirmar recibido"* para avisar que ya la viste:`,
      urlTareas
    ].filter((l) => l !== null);

    return `https://wa.me/${telLimpio}?text=${encodeURIComponent(lineas.join('\n'))}`;
  };

  const abrirModalNuevaTarea = () => {
    if (!puedeAsignarTareas) return;
    setTareaEditandoId(null);
    setTituloTarea('');
    setDescTarea('');
    setResponsableId('');
    setPrioridad('media');
    setFechaLimite('');
    setMostrarModalTarea(true);
  };

  const abrirModalEditarTarea = (tarea: any) => {
    if (!puedeAsignarTareas) return;
    setTareaEditandoId(tarea.id);
    setTituloTarea(tarea.titulo || '');
    setDescTarea(tarea.descripcion || '');
    setResponsableId(tarea.responsable_id || '');
    setPrioridad(tarea.prioridad || 'media');
    setFechaLimite(tarea.fecha_limite || '');
    setMostrarModalTarea(true);
  };

  const handleGuardarTarea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!perfil || !empresa || !puedeAsignarTareas) return;

    const idDestino = responsableId || perfil.id;
    const personaDestino = equipo.find((m) => m.id === idDestino);

    if (tareaEditandoId) {
      await supabase
        .from('tareas_equipo')
        .update({
          responsable_id: idDestino,
          titulo: tituloTarea.trim(),
          descripcion: descTarea.trim() || null,
          prioridad,
          fecha_limite: fechaLimite || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', tareaEditandoId);
    } else {
      await supabase.from('tareas_equipo').insert({
        empresa_id: empresa.id,
        creador_id: perfil.id,
        responsable_id: idDestino,
        titulo: tituloTarea.trim(),
        descripcion: descTarea.trim() || null,
        prioridad,
        fecha_limite: fechaLimite || null,
        estado: 'pendiente'
      });

      if (idDestino !== perfil.id && personaDestino) {
        setAvisoWhatsapp({
          responsableNombre: personaDestino.nombre,
          telefono: personaDestino.telefono_whatsapp || null,
          titulo: tituloTarea.trim(),
          descripcion: descTarea.trim(),
          fechaLimite,
          prioridad
        });
      }
    }

    setMostrarModalTarea(false);
    setTareaEditandoId(null);
    setTituloTarea('');
    setDescTarea('');
    setFechaLimite('');
    cargarDatos();
  };

  const confirmarRecepcionTarea = async (id: string) => {
    await supabase
      .from('tareas_equipo')
      .update({
        confirmada_en: new Date().toISOString(),
        estado: 'en_proceso',
        updated_at: new Date().toISOString()
      })
      .eq('id', id);
    cargarDatos();
  };

  const eliminarTarea = async (id: string) => {
    if (!puedeAsignarTareas) return;
    if (!confirm('¿Eliminar esta tarea?')) return;
    await supabase.from('tareas_equipo').delete().eq('id', id);
    cargarDatos();
  };

  const handleCrearPub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!perfil || !empresa || !puedeAsignarTareas) return;

    await supabase.from('publicaciones_equipo').insert({
      empresa_id: empresa.id,
      autor_id: perfil.id,
      titulo: tituloPub.trim(),
      contenido: contenidoPub.trim(),
      categoria: categoriaPub
    });

    setMostrarModalPub(false);
    setTituloPub('');
    setContenidoPub('');
    cargarDatos();
  };

  const cambiarEstadoTarea = async (id: string, nuevoEstado: string) => {
    await supabase
      .from('tareas_equipo')
      .update({ estado: nuevoEstado, updated_at: new Date().toISOString() })
      .eq('id', id);
    cargarDatos();
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-sky-400" />
            Coordinación y Tareas Internas
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {puedeAsignarTareas
              ? `Asigná y coordiná tareas del equipo y novedades de ${empresa?.nombre}.`
              : `Consultá y completá tus tareas asignadas y novedades de ${empresa?.nombre}.`}
          </p>
        </div>

        <div className="flex gap-2">
          {puedeAsignarTareas && tabActiva === 'tareas' && (
            <button
              onClick={abrirModalNuevaTarea}
              className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nueva Tarea
            </button>
          )}
          {puedeAsignarTareas && tabActiva === 'novedades' && (
            <button
              onClick={() => setMostrarModalPub(true)}
              className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Publicar Novedad
            </button>
          )}
        </div>
      </div>

      {/* Banner de Aviso por WhatsApp */}
      {puedeAsignarTareas && avisoWhatsapp && (
        <div className="bg-emerald-950/50 border border-emerald-500/40 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase text-emerald-300">
                ¡Tarea asignada a {avisoWhatsapp.responsableNombre}!
              </h4>
              {avisoWhatsapp.telefono ? (
                <p className="text-xs text-slate-300 mt-0.5">
                  Enviá el aviso por WhatsApp para que <strong>{avisoWhatsapp.responsableNombre}</strong> la vea al instante y confirme que la recibió.
                </p>
              ) : (
                <p className="text-xs text-amber-300 mt-0.5 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {avisoWhatsapp.responsableNombre} todavía no tiene WhatsApp cargado (podés agregarlo en <strong>Panel Admin → Personal</strong>).
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {avisoWhatsapp.telefono && (
              <a
                href={construirLinkWhatsappTarea({
                  responsableNombre: avisoWhatsapp.responsableNombre,
                  telefono: avisoWhatsapp.telefono,
                  titulo: avisoWhatsapp.titulo,
                  descripcion: avisoWhatsapp.descripcion,
                  fechaLimite: avisoWhatsapp.fechaLimite,
                  prioridad: avisoWhatsapp.prioridad
                })}
                target="_blank"
                rel="noreferrer"
                onClick={() => setAvisoWhatsapp(null)}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 transition-colors shadow-md"
              >
                <MessageCircle className="w-4 h-4" />
                Enviar aviso por WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() => setAvisoWhatsapp(null)}
              className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              title="Cerrar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Selector de Solapa */}
      <div className="flex gap-2 border-b border-slate-800 text-xs">
        <button
          onClick={() => setTabActiva('tareas')}
          className={`pb-2.5 px-3 font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
            tabActiva === 'tareas'
              ? 'text-sky-400 border-b-2 border-sky-400'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CheckSquare className="w-4 h-4" /> Tareas Pendientes ({tareas.filter(t => t.estado !== 'completada').length})
        </button>
        <button
          onClick={() => setTabActiva('novedades')}
          className={`pb-2.5 px-3 font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
            tabActiva === 'novedades'
              ? 'text-sky-400 border-b-2 border-sky-400'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <MessageSquare className="w-4 h-4" /> Novedades y Campañas ({novedades.length})
        </button>
      </div>

      {/* Contenido: Tareas */}
      {tabActiva === 'tareas' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['pendiente', 'en_proceso', 'completada'] as const).map((colEstado) => {
            const tareasCol = tareas.filter((t) => t.estado === colEstado);
            const tituloCol =
              colEstado === 'pendiente' ? 'Por Hacer' :
              colEstado === 'en_proceso' ? 'En Progreso' : 'Completadas';

            return (
              <div key={colEstado} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800/80">
                  <span className="text-xs font-black uppercase text-slate-300 tracking-wider">
                    {tituloCol}
                  </span>
                  <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-bold">
                    {tareasCol.length}
                  </span>
                </div>

                <div className="space-y-2.5 overflow-y-auto max-h-[550px] pr-1">
                  {tareasCol.length === 0 ? (
                    <p className="text-slate-600 text-[11px] text-center py-6">Sin tareas en esta etapa</p>
                  ) : (
                    tareasCol.map((tarea) => {
                      const esMiTarea = tarea.responsable_id === perfil?.id;
                      const asignadaAOtro = tarea.responsable_id && tarea.responsable_id !== tarea.creador_id;
                      const telResponsable = tarea.perfiles?.telefono_whatsapp;
                      const esDeIA = esTareaDeGemiAi(tarea.descripcion);

                      return (
                        <div
                          key={tarea.id}
                          className="bg-slate-950 border border-slate-800/90 rounded-xl p-3 space-y-2.5 shadow-sm"
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div className="space-y-1">
                              {esDeIA && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30">
                                  <Sparkles className="w-2.5 h-2.5" /> GEMI AI
                                </span>
                              )}
                              <h4 className="text-xs font-bold text-white leading-snug">{tarea.titulo}</h4>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <span className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded ${
                                tarea.prioridad === 'urgente' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30' :
                                tarea.prioridad === 'alta' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' :
                                'bg-slate-800 text-slate-400'
                              }`}>
                                {tarea.prioridad}
                              </span>
                              {puedeAsignarTareas && telResponsable && colEstado !== 'completada' && (
                                <a
                                  href={construirLinkWhatsappTarea({
                                    responsableNombre: tarea.perfiles?.nombre || 'Equipo',
                                    telefono: telResponsable,
                                    titulo: tarea.titulo,
                                    descripcion: tarea.descripcion,
                                    fechaLimite: tarea.fecha_limite,
                                    prioridad: tarea.prioridad
                                  })}
                                  target="_blank"
                                  rel="noreferrer"
                                  title={`Reenviar aviso por WhatsApp a ${tarea.perfiles?.nombre}`}
                                  className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                </a>
                              )}
                              {puedeAsignarTareas && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => abrirModalEditarTarea(tarea)}
                                    title="Editar tarea o fecha"
                                    className="p-1 text-slate-400 hover:text-sky-400 rounded hover:bg-slate-900 cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => eliminarTarea(tarea.id)}
                                    title="Eliminar tarea"
                                    className="p-1 text-slate-500 hover:text-rose-400 rounded hover:bg-slate-900 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {tarea.descripcion && (
                            <p className="text-[11px] text-slate-400 line-clamp-2">{tarea.descripcion}</p>
                          )}

                          {asignadaAOtro && colEstado !== 'completada' && (
                            <div>
                              {tarea.confirmada_en ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Confirmada por {tarea.perfiles?.nombre}
                                </span>
                              ) : esMiTarea ? (
                                <button
                                  type="button"
                                  onClick={() => confirmarRecepcionTarea(tarea.id)}
                                  className="w-full py-1.5 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                                >
                                  <ThumbsUp className="w-3.5 h-3.5" /> Confirmar recibido
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400/90 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                                  Esperando confirmación de {tarea.perfiles?.nombre}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-900">
                            <span className="flex items-center gap-1 text-slate-300 font-semibold">
                              <User className="w-3 h-3 text-sky-400" />
                              {tarea.perfiles?.nombre || 'Sin asignar'}
                            </span>
                            {puedeAsignarTareas ? (
                              <button
                                type="button"
                                onClick={() => abrirModalEditarTarea(tarea)}
                                title="Clic para cambiar fecha límite"
                                className="flex items-center gap-1 text-slate-300 hover:text-sky-400 cursor-pointer font-mono"
                              >
                                <Calendar className="w-3 h-3 text-sky-400" />
                                {tarea.fecha_limite ? formatearFechaAR(tarea.fecha_limite) : 'Sin fecha'}
                              </button>
                            ) : (
                              <span className="flex items-center gap-1 text-slate-400 font-mono">
                                <Calendar className="w-3 h-3 text-sky-400" />
                                {tarea.fecha_limite ? formatearFechaAR(tarea.fecha_limite) : 'Sin fecha'}
                              </span>
                            )}
                          </div>

                          <div className="flex justify-end gap-1.5 pt-1">
                            {colEstado !== 'pendiente' && (
                              <button
                                onClick={() => cambiarEstadoTarea(tarea.id, 'pendiente')}
                                className="text-[10px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-slate-900 cursor-pointer"
                              >
                                ← Mover
                              </button>
                            )}
                            {colEstado !== 'en_proceso' && (
                              <button
                                onClick={() => cambiarEstadoTarea(tarea.id, 'en_proceso')}
                                className="text-[10px] text-sky-400 hover:bg-sky-500/10 px-1.5 py-0.5 rounded bg-slate-900 cursor-pointer"
                              >
                                En Progreso
                              </button>
                            )}
                            {colEstado !== 'completada' && (
                              <button
                                onClick={() => cambiarEstadoTarea(tarea.id, 'completada')}
                                className="text-[10px] text-emerald-400 hover:bg-emerald-500/10 px-1.5 py-0.5 rounded bg-slate-900 cursor-pointer font-bold"
                              >
                                ✓ Listo
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Contenido: Novedades */}
      {tabActiva === 'novedades' && (
        <div className="space-y-4 max-w-3xl">
          {novedades.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-xs">
              No hay publicaciones ni comunicados activos todavía.
            </div>
          ) : (
            novedades.map((pub) => (
              <div key={pub.id} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{pub.autor?.nombre} {pub.autor?.apellido || ''}</span>
                    <span className="text-slate-600">•</span>
                    <span className="text-[10px] uppercase font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-full">
                      {pub.categoria}
                    </span>
                  </div>
                  <span className="text-slate-500 text-[11px]">
                    {new Date(pub.created_at).toLocaleDateString()}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-100">{pub.titulo}</h3>
                <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">{pub.contenido}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal Crear / Editar Tarea */}
      {mostrarModalTarea && puedeAsignarTareas && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleGuardarTarea} className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                {tareaEditandoId ? 'Editar Tarea' : 'Crear Nueva Tarea'}
              </h3>
              <button
                type="button"
                onClick={() => setMostrarModalTarea(false)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Título de la Tarea</label>
              <input
                type="text"
                required
                placeholder="Ej. Coordinar sesión de fotos o Enviar curva al taller"
                value={tituloTarea}
                onChange={(e) => setTituloTarea(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Detalle / Instrucciones</label>
              <textarea
                rows={2}
                placeholder="Detalle opcional..."
                value={descTarea}
                onChange={(e) => setDescTarea(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Responsable</label>
                <select
                  value={responsableId}
                  onChange={(e) => setResponsableId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="">Yo mismo</option>
                  {equipo.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre} {m.apellido || ''} {m.telefono_whatsapp ? '📲' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Prioridad</label>
                <select
                  value={prioridad}
                  onChange={(e) => setPrioridad(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="baja">Baja</option>
                  <option value="media">Media</option>
                  <option value="alta">Alta</option>
                  <option value="urgente">Urgente</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] uppercase font-bold text-slate-400">Fecha Límite</label>
                {fechaLimite && (
                  <button
                    type="button"
                    onClick={() => setFechaLimite('')}
                    className="text-[10px] text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    Quitar fecha
                  </button>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: 'Hoy', dias: 0 },
                  { label: 'Mañana', dias: 1 },
                  { label: '+3 días', dias: 3 },
                  { label: '+7 días', dias: 7 },
                ].map((atajo) => {
                  const valorAtajo = obtenerFechaOffset(atajo.dias);
                  const activo = fechaLimite === valorAtajo;
                  return (
                    <button
                      key={atajo.label}
                      type="button"
                      onClick={() => setFechaLimite(valorAtajo)}
                      className={`py-1.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                        activo
                          ? 'bg-sky-500/20 border-sky-500 text-sky-400'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {atajo.label}
                    </button>
                  );
                })}
              </div>

              <input
                type="date"
                value={fechaLimite}
                onChange={(e) => setFechaLimite(e.target.value)}
                onClick={(e) => (e.currentTarget as any).showPicker?.()}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500 [color-scheme:dark] cursor-pointer"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMostrarModalTarea(false)}
                className="px-3 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black rounded-xl uppercase tracking-wider cursor-pointer"
              >
                {tareaEditandoId ? 'Guardar Cambios' : 'Guardar Tarea'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Nueva Publicación */}
      {mostrarModalPub && puedeAsignarTareas && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleCrearPub} className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-sm font-black text-white uppercase tracking-wider">Publicar Novedad o Campaña</h3>

            <div>
              <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Título</label>
              <input
                type="text"
                required
                placeholder="Ej. Lanzamiento Drop Invierno o Canje con @artista"
                value={tituloPub}
                onChange={(e) => setTituloPub(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Categoría</label>
              <select
                value={categoriaPub}
                onChange={(e) => setCategoriaPub(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="novedades">Novedades Generales</option>
                <option value="marketing">Marketing & Influencers</option>
                <option value="produccion">Producción & Talleres</option>
                <option value="tienda_web">Tienda Online</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Contenido / Novedad</label>
              <textarea
                rows={4}
                required
                placeholder="Escribí los detalles que todo el equipo debe saber..."
                value={contenidoPub}
                onChange={(e) => setContenidoPub(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMostrarModalPub(false)}
                className="px-3 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black rounded-xl uppercase tracking-wider cursor-pointer"
              >
                Publicar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};