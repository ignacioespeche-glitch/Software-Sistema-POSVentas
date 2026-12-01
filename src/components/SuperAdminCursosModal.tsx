import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Film, Upload, Trash2, X, Check } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  empresas: { empresa_id: string; nombre: string }[];
}

export const SuperAdminCursosModal = ({ isOpen, onClose, empresas }: Props) => {
  const [cursos, setCursos] = useState<any[]>([]);
  const [titulo, setTitulo] = useState('');
  const [modulo, setModulo] = useState('Ventas & Caja');
  const [duracion, setDuracion] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [archivoMp4, setArchivoMp4] = useState<File | null>(null);
  const [subiendo, setSubiendo] = useState(false);

  // Asignación para Plan Pro
  const [empresaAsignarId, setEmpresaAsignarId] = useState<string>(empresas[0]?.empresa_id || '');
  const [cursosAsignadosIds, setCursosAsignadosIds] = useState<string[]>([]);

  useEffect(() => {
    if (empresas.length > 0 && !empresaAsignarId) {
      setEmpresaAsignarId(empresas[0].empresa_id);
    }
  }, [empresas, empresaAsignarId]);

  const cargarCursos = async () => {
    const { data } = await supabase
      .from('saas_cursos')
      .select('*')
      .order('orden', { ascending: true })
      .order('created_at', { ascending: false });
    setCursos(data || []);
  };

  const cargarAsignacionesEmpresa = async (empId: string) => {
    if (!empId) return;
    const { data } = await supabase
      .from('saas_cursos_asignados')
      .select('curso_id')
      .eq('empresa_id', empId);
    setCursosAsignadosIds((data || []).map((r: any) => r.curso_id));
  };

  useEffect(() => {
    if (isOpen) {
      cargarCursos();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && empresaAsignarId) {
      cargarAsignacionesEmpresa(empresaAsignarId);
    }
  }, [isOpen, empresaAsignarId]);

  if (!isOpen) return null;

  const handleSubirCurso = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archivoMp4 || !titulo.trim()) {
      alert('Completá el título y seleccioná un archivo de video (.mp4).');
      return;
    }

    setSubiendo(true);
    try {
      const ext = archivoMp4.name.split('.').pop()?.toLowerCase() || 'mp4';
      const filePath = `videos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('cursos-videos')
        .upload(filePath, archivoMp4, {
          contentType: archivoMp4.type || 'video/mp4',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: pubData } = supabase.storage.from('cursos-videos').getPublicUrl(filePath);

      const { error: dbError } = await supabase.from('saas_cursos').insert({
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || null,
        modulo: modulo.trim() || 'General',
        duracion_texto: duracion.trim() || null,
        video_url: pubData.publicUrl,
        storage_path: filePath,
        orden: cursos.length + 1,
        activo: true
      });

      if (dbError) throw dbError;

      setTitulo('');
      setDescripcion('');
      setDuracion('');
      setArchivoMp4(null);
      await cargarCursos();
      alert('Video .mp4 subido y publicado con éxito.');
    } catch (err: any) {
      alert('Error subiendo video: ' + err.message);
    } finally {
      setSubiendo(false);
    }
  };

  const handleToggleAsignacion = async (cursoId: string) => {
    if (!empresaAsignarId) return;
    const yaAsignado = cursosAsignadosIds.includes(cursoId);

    if (yaAsignado) {
      await supabase
        .from('saas_cursos_asignados')
        .delete()
        .eq('empresa_id', empresaAsignarId)
        .eq('curso_id', cursoId);
      setCursosAsignadosIds((prev) => prev.filter((id) => id !== cursoId));
    } else {
      await supabase
        .from('saas_cursos_asignados')
        .insert({ empresa_id: empresaAsignarId, curso_id: cursoId });
      setCursosAsignadosIds((prev) => [...prev, cursoId]);
    }
  };

  const handleEliminarCurso = async (curso: any) => {
    if (!confirm(`¿Eliminar el curso "${curso.titulo}"?`)) return;
    if (curso.storage_path) {
      await supabase.storage.from('cursos-videos').remove([curso.storage_path]);
    }
    await supabase.from('saas_cursos').delete().eq('id', curso.id);
    cargarCursos();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full p-6 space-y-6 my-auto shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-sky-400">
              Capacitación Propia · MP4 en Supabase Storage
            </span>
            <h3 className="text-lg font-black text-white flex items-center gap-2 mt-0.5">
              <Film className="w-5 h-5 text-sky-400" />
              Gestionar Cursos & Videos
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          {/* Subir nuevo video MP4 */}
          <form onSubmit={handleSubirCurso} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h4 className="font-black text-sm text-white">1. Subir nuevo video (.mp4)</h4>

            <div>
              <label className="block text-slate-400 font-bold mb-1">Título del video</label>
              <input
                type="text"
                required
                placeholder="Ej. Cómo abrir y cerrar caja diaria"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Módulo</label>
                <input
                  type="text"
                  value={modulo}
                  onChange={(e) => setModulo(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Duración (opcional)</label>
                <input
                  type="text"
                  placeholder="Ej. 04:20"
                  value={duracion}
                  onChange={(e) => setDuracion(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1">Descripción breve</label>
              <textarea
                rows={2}
                placeholder="Qué aprende el empleado en este video..."
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white"
              />
            </div>

            <div>
              <label className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-slate-900 border border-dashed border-slate-700 hover:border-sky-500 text-slate-200 cursor-pointer">
                <Upload className="w-4 h-4 text-sky-400" />
                <span>{archivoMp4 ? archivoMp4.name : 'Seleccionar archivo .mp4'}</span>
                <input
                  type="file"
                  accept="video/mp4,video/*"
                  className="hidden"
                  onChange={(e) => setArchivoMp4(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={subiendo}
              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-black uppercase tracking-wider cursor-pointer"
            >
              {subiendo ? 'Subiendo video...' : 'Publicar Curso en GEMI'}
            </button>
          </form>

          {/* Biblioteca y asignación para Plan Pro */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h4 className="font-black text-sm text-white">2. Biblioteca & Asignación (Plan Pro)</h4>
            <div>
              <label className="block text-slate-400 font-bold mb-1">
                Asignar cursos puntuales a empresa (Plan Pro):
              </label>
              <select
                value={empresaAsignarId}
                onChange={(e) => setEmpresaAsignarId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
              >
                {empresas.map((emp) => (
                  <option key={emp.empresa_id} value={emp.empresa_id}>
                    {emp.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {cursos.length === 0 ? (
                <p className="text-center text-slate-500 py-8">Todavía no subiste videos.</p>
              ) : (
                cursos.map((c) => {
                  const asignado = cursosAsignadosIds.includes(c.id);
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-xl p-3"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{c.titulo}</p>
                        <span className="text-[10px] text-slate-400 uppercase">{c.modulo}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleAsignacion(c.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                            asignado
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {asignado && <Check className="w-3 h-3" />}
                          {asignado ? 'Asignado' : 'Asignar'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleEliminarCurso(c)}
                          className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                          title="Eliminar video"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};