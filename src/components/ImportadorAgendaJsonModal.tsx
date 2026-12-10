import { useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  FileJson,
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Download
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onImportado?: () => void;
}

interface EventoJsonNormalizado {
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

const RESPONSABLES_MAP: Record<string, { email: string; nombre: string }> = {
  igna: { email: 'igna03espeche@gmail.com', nombre: 'Igna' },
  'igna03espeche@gmail.com': { email: 'igna03espeche@gmail.com', nombre: 'Igna' },
  giuli: { email: 'giuliimicarelli1@gmail.com', nombre: 'Giuli' },
  juli: { email: 'giuliimicarelli1@gmail.com', nombre: 'Giuli' },
  'giuliimicarelli1@gmail.com': { email: 'giuliimicarelli1@gmail.com', nombre: 'Giuli' },
  juan: { email: 'gimenezjuan2468@gmail.com', nombre: 'Juan' },
  'gimenezjuan2468@gmail.com': { email: 'gimenezjuan2468@gmail.com', nombre: 'Juan' }
};

const CATEGORIAS_VALIDAS = new Set([
  'atender_local',
  'visita_cliente',
  'desarrollo_mejoras',
  'contenido_marketing',
  'proveedores_logistica',
  'evento_personal'
]);

export const ImportadorAgendaJsonModal = ({ isOpen, onClose, onImportado }: Props) => {
  const inputFileRef = useRef<HTMLInputElement | null>(null);
  const [nombreArchivo, setNombreArchivo] = useState<string>('');
  const [eventosListos, setEventosListos] = useState<EventoJsonNormalizado[]>([]);
  const [errores, setErrores] = useState<string[]>([]);
  const [reemplazarRango, setReemplazarRango] = useState<boolean>(true);
  const [guardando, setGuardando] = useState<boolean>(false);

  if (!isOpen) return null;

  const resetearEstado = () => {
    setNombreArchivo('');
    setEventosListos([]);
    setErrores([]);
    if (inputFileRef.current) inputFileRef.current.value = '';
  };

  const handleDescargarPlantilla = () => {
    const ejemplo = [
      {
        fecha: '2026-12-28',
        hora: '09:00 a 10:00',
        titulo: 'Weekly Kickoff - reunión de dirección GEMI',
        categoria: 'desarrollo_mejoras',
        responsable: 'Igna',
        local_o_cliente: null,
        notas: 'Revisar métricas y objetivos de la semana.'
      },
      {
        fecha: '2026-12-28',
        hora: '10:00 a 15:00',
        titulo: 'Atender local - turno habitual',
        categoria: 'atender_local',
        responsable: 'Igna',
        local_o_cliente: 'Aspen Clothing',
        notas: null
      }
    ];

    const blob = new Blob([JSON.stringify(ejemplo, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla-agenda-gemi.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const procesarArchivoJson = async (file: File) => {
    setNombreArchivo(file.name);
    setErrores([]);
    setEventosListos([]);

    try {
      const texto = await file.text();
      const parsed = JSON.parse(texto);
      const listaCruda = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.eventos)
        ? parsed.eventos
        : null;

      if (!listaCruda) {
        setErrores([
          'El archivo JSON debe ser una lista [...] o un objeto con la propiedad "eventos": [...].'
        ]);
        return;
      }

      const validos: EventoJsonNormalizado[] = [];
      const errs: string[] = [];

      listaCruda.forEach((item: any, idx: number) => {
        const fila = idx + 1;
        const fecha = String(item?.fecha || '').trim();
        const titulo = String(item?.titulo || '').trim();

        if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
          errs.push(`Ítem #${fila}: fecha inválida ("${fecha}"). Debe ser YYYY-MM-DD.`);
          return;
        }
        if (!titulo) {
          errs.push(`Ítem #${fila}: falta el título.`);
          return;
        }

        const claveResp = String(
          item?.responsable_email || item?.responsable_nombre || item?.responsable || ''
        )
          .toLowerCase()
          .trim();

        const respInfo = RESPONSABLES_MAP[claveResp];
        if (!respInfo) {
          errs.push(
            `Ítem #${fila} ("${titulo}"): responsable desconocido ("${claveResp}"). Usá Igna, Giuli o Juan.`
          );
          return;
        }

        const catRaw = String(item?.categoria || 'evento_personal').trim();
        const categoria = CATEGORIAS_VALIDAS.has(catRaw) ? catRaw : 'evento_personal';

        validos.push({
          fecha,
          hora: item?.hora ? String(item.hora).trim() : null,
          titulo,
          categoria,
          responsable_email: respInfo.email,
          responsable_nombre: respInfo.nombre,
          local_o_cliente: item?.local_o_cliente ? String(item.local_o_cliente).trim() : null,
          notas: item?.notas ? String(item.notas).trim() : null,
          completado: Boolean(item?.completado)
        });
      });

      setEventosListos(validos);
      setErrores(errs);
    } catch (e: any) {
      setErrores(['No se pudo leer el JSON: ' + (e?.message || 'formato inválido')]);
    }
  };

  const handleConfirmarImportacion = async () => {
    if (eventosListos.length === 0) return;
    setGuardando(true);

    try {
      if (reemplazarRango) {
        const fechasOrdenadas = [...new Set(eventosListos.map((e) => e.fecha))].sort();
        const minFecha = fechasOrdenadas[0];
        const maxFecha = fechasOrdenadas[fechasOrdenadas.length - 1];

        const { error: delErr } = await supabase
          .from('saas_calendario_equipo')
          .delete()
          .gte('fecha', minFecha)
          .lte('fecha', maxFecha);

        if (delErr) throw delErr;
      }

      const { error: insErr } = await supabase
        .from('saas_calendario_equipo')
        .insert(eventosListos);

      if (insErr) throw insErr;

      alert(`Se cargaron ${eventosListos.length} eventos en el calendario del equipo.`);
      resetearEstado();
      onImportado?.();
      onClose();
    } catch (err: any) {
      alert('Error al importar eventos: ' + (err?.message || 'error desconocido'));
    } finally {
      setGuardando(false);
    }
  };

  const fechasUnicas = [...new Set(eventosListos.map((e) => e.fecha))].sort();

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl my-auto">
        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-sky-400">
              Carga Masiva · Calendario Equipo
            </span>
            <h3 className="font-black text-base text-white flex items-center gap-2 mt-0.5">
              <FileJson className="w-4 h-4 text-sky-400" />
              Importar Agenda desde archivo .JSON
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              resetearEstado();
              onClose();
            }}
            className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs">
          <span className="text-slate-400">
            Subí un <code className="text-sky-400">.json</code> con los bloques de Igna, Giuli y Juan.
          </span>
          <button
            type="button"
            onClick={handleDescargarPlantilla}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            Plantilla .json
          </button>
        </div>

        <div
          onClick={() => inputFileRef.current?.click()}
          className="border-2 border-dashed border-slate-700 hover:border-sky-500/60 bg-slate-950/60 rounded-2xl p-6 text-center cursor-pointer transition-colors space-y-2"
        >
          <Upload className="w-7 h-7 text-sky-400 mx-auto" />
          <p className="text-xs font-bold text-white">
            {nombreArchivo ? `Archivo seleccionado: ${nombreArchivo}` : 'Hacé clic para elegir tu archivo .json'}
          </p>
          <p className="text-[11px] text-slate-500">
            Se sincroniza al instante con el panel, Google Calendar y los iPhone.
          </p>
          <input
            ref={inputFileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) procesarArchivoJson(f);
            }}
          />
        </div>

        {errores.length > 0 && (
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 space-y-1 text-xs text-rose-300 max-h-36 overflow-y-auto">
            <div className="font-black flex items-center gap-1.5 text-rose-400">
              <AlertTriangle className="w-4 h-4" />
              Revisá estos detalles ({errores.length}):
            </div>
            {errores.map((err, i) => (
              <p key={i} className="text-[11px]">
                • {err}
              </p>
            ))}
          </div>
        )}

        {eventosListos.length > 0 && (
          <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-black text-emerald-400">
                ✓ {eventosListos.length} eventos listos para cargar
              </span>
              {fechasUnicas.length > 0 && (
                <span className="text-[11px] font-mono text-slate-400">
                  {fechasUnicas[0]} → {fechasUnicas[fechasUnicas.length - 1]}
                </span>
              )}
            </div>

            <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
              {eventosListos.slice(0, 12).map((ev, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between bg-slate-900/90 px-2.5 py-1.5 rounded-lg text-[11px]"
                >
                  <span className="text-white font-semibold truncate pr-2">
                    <strong className="text-sky-400">{ev.responsable_nombre}</strong> · {ev.titulo}
                  </span>
                  <span className="text-slate-400 font-mono shrink-0">
                    {ev.fecha} {ev.hora ? `(${ev.hora})` : ''}
                  </span>
                </div>
              ))}
              {eventosListos.length > 12 && (
                <p className="text-[11px] text-slate-500 text-center pt-1">
                  ...y {eventosListos.length - 12} eventos más.
                </p>
              )}
            </div>

            <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer pt-1 border-t border-slate-800">
              <input
                type="checkbox"
                checked={reemplazarRango}
                onChange={(e) => setReemplazarRango(e.target.checked)}
              />
              <span>
                Reemplazar eventos existentes en ese rango de fechas (evita duplicados si resubís el archivo)
              </span>
            </label>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => {
              resetearEstado();
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={eventosListos.length === 0 || guardando}
            onClick={handleConfirmarImportacion}
            className="bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black px-5 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            {guardando ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            {guardando ? 'Importando...' : `Cargar ${eventosListos.length} eventos`}
          </button>
        </div>
      </div>
    </div>
  );
};