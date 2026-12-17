import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { registrarAuditoria } from '../lib/auditoria';
import {
  RefreshCw,
  AlertOctagon,
  CheckCircle2,
  Search,
  X
} from 'lucide-react';

interface PrendaVariante {
  id: string;
  productoNombre: string;
  color: string;
  talle: string;
  barcode?: string | null;
  precioVenta: number;
  stockActual: number;
}

export const CambiosDevolucionesView = () => {
  const { perfil, empresa, sucursalActiva, cajaActiva } = useAuth();

  const sucursalEfectivaId =
    perfil?.rol === 'admin'
      ? sucursalActiva?.id || perfil?.sucursal_id || ''
      : perfil?.sucursal_id || sucursalActiva?.id || '';

  const sucursalEfectivaNombre = sucursalActiva?.nombre || 'Sucursal Activa';

  const [variantes, setVariantes] = useState<PrendaVariante[]>([]);
  const [busquedaEntrante, setBusquedaEntrante] = useState('');
  const [busquedaSaliente, setBusquedaSaliente] = useState('');

  const [varianteEntranteId, setVarianteEntranteId] = useState('');
  const [varianteSalienteId, setVarianteSalienteId] = useState('');
  const [motivo, setMotivo] = useState<'cambio_talle' | 'cambio_modelo' | 'falla_merma'>('cambio_talle');
  const [metodoPagoDiferencia, setMetodoPagoDiferencia] = useState<'efectivo' | 'transferencia' | 'tarjeta'>('efectivo');
  const [observaciones, setObservaciones] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [resultadoOperacion, setResultadoOperacion] = useState<any | null>(null);

  useEffect(() => {
    if (sucursalEfectivaId) {
      cargarVariantes();
    }
  }, [sucursalEfectivaId, empresa?.id, perfil?.empresa_id]);

  const cargarVariantes = async () => {
    if (!sucursalEfectivaId) return;
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id || null;

    let query = supabase
      .from('variantes')
      .select(`
        id,
        color,
        barcode,
        talles_catalogo (etiqueta),
        productos!inner (
          id,
          nombre,
          precio_venta,
          empresa_id,
          sucursal_id,
          activo,
          productos_precios_sucursal (sucursal_id, precio_venta)
        ),
        stock_sucursal (cantidad, sucursal_id)
      `)
      .eq('activo', true)
      .eq('productos.activo', true)
      .eq('productos.sucursal_id', sucursalEfectivaId);

    if (empresaIdEfectivo) {
      query = query.eq('productos.empresa_id', empresaIdEfectivo);
    }

    const { data } = await query;

    if (data) {
      const items: PrendaVariante[] = data.map((v: any) => {
        const precioSuc = v.productos?.productos_precios_sucursal?.find(
          (ps: any) => String(ps.sucursal_id) === String(sucursalEfectivaId)
        );
        const precioFinal = precioSuc
          ? Number(precioSuc.precio_venta || 0)
          : Number(v.productos?.precio_venta || 0);

        const registrosSuc = (v.stock_sucursal || []).filter(
          (s: any) => String(s.sucursal_id) === String(sucursalEfectivaId)
        );
        const stockTotal = registrosSuc.reduce(
          (acc: number, s: any) => acc + Number(s.cantidad || 0),
          0
        );

        return {
          id: v.id,
          productoNombre: v.productos?.nombre || 'Prenda',
          color: v.color,
          talle: v.talles_catalogo?.etiqueta || '',
          barcode: v.barcode || null,
          precioVenta: precioFinal,
          stockActual: stockTotal
        };
      });

      items.sort((a, b) => {
        const cmp = a.productoNombre.localeCompare(b.productoNombre);
        if (cmp !== 0) return cmp;
        return a.color.localeCompare(b.color);
      });

      setVariantes(items);
      if (items.length > 0) {
        setVarianteEntranteId((prev) => (prev && items.some((i) => i.id === prev) ? prev : items[0].id));
        setVarianteSalienteId((prev) => (prev && items.some((i) => i.id === prev) ? prev : items[0].id));
      } else {
        setVarianteEntranteId('');
        setVarianteSalienteId('');
      }
    }
  };

  const filtrarVariantes = (queryTexto: string) => {
    const q = queryTexto.trim().toLowerCase();
    if (!q) return variantes;
    const palabras = q.split(/\s+/);
    return variantes.filter((v) => {
      const texto = `${v.productoNombre} ${v.color} talle ${v.talle} ${v.talle} ${v.barcode || ''}`.toLowerCase();
      return palabras.every((p) => texto.includes(p));
    });
  };

  const variantesEntrantesFiltradas = filtrarVariantes(busquedaEntrante);
  const variantesSalientesFiltradas = filtrarVariantes(busquedaSaliente);

  const handleBusquedaEntranteChange = (valor: string) => {
    setBusquedaEntrante(valor);
    const matches = filtrarVariantes(valor);
    if (matches.length > 0) {
      setVarianteEntranteId(matches[0].id);
    }
  };

  const handleBusquedaSalienteChange = (valor: string) => {
    setBusquedaSaliente(valor);
    const matches = filtrarVariantes(valor);
    if (matches.length > 0) {
      setVarianteSalienteId(matches[0].id);
    }
  };

  const prendaEntrante = variantes.find((v) => v.id === varianteEntranteId);
  const prendaSaliente = variantes.find((v) => v.id === varianteSalienteId);

  const precioEntrante = prendaEntrante?.precioVenta || 0;
  const precioSaliente = motivo === 'falla_merma' ? 0 : prendaSaliente?.precioVenta || 0;
  const diferenciaMonto = precioSaliente - precioEntrante;

  const handleProcesarOperacion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sucursalEfectivaId) return;

    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    const usuarioIdEfectivo = perfil?.id || null;

    if (motivo !== 'falla_merma' && !cajaActiva) {
      alert('Se requiere un turno de caja abierto en ' + sucursalEfectivaNombre);
      return;
    }

    if (motivo !== 'falla_merma' && prendaSaliente && prendaSaliente.stockActual <= 0) {
      alert('La prenda saliente seleccionada no tiene stock disponible en este local');
      return;
    }

    setGuardando(true);
    try {
      if (motivo === 'falla_merma') {
        if (prendaEntrante) {
          const nuevoStock = Math.max(0, prendaEntrante.stockActual - 1);
          await supabase
            .from('stock_sucursal')
            .upsert(
              {
                variante_id: prendaEntrante.id,
                sucursal_id: sucursalEfectivaId,
                cantidad: nuevoStock,
                updated_at: new Date().toISOString()
              },
              { onConflict: 'variante_id,sucursal_id' }
            );

          await supabase.from('movimientos_stock').insert({
            variante_id: prendaEntrante.id,
            sucursal_id: sucursalEfectivaId,
            tipo_movimiento: 'falla_merma',
            cantidad_delta: -1,
            stock_resultante: nuevoStock,
            usuario_id: usuarioIdEfectivo
          });

          if (empresaIdEfectivo) {
            await registrarAuditoria({
              empresaId: empresaIdEfectivo,
              sucursalId: sucursalEfectivaId,
              usuarioId: usuarioIdEfectivo || undefined,
              usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
              accion: 'FALLA_MERMA_REGISTRADA',
              detalle: `Baja por falla/merma: ${prendaEntrante.productoNombre} (${prendaEntrante.color} · Talle ${prendaEntrante.talle}) en ${sucursalEfectivaNombre}${observaciones ? ` · Obs: ${observaciones}` : ''}.`
            });
          }
        }

        setResultadoOperacion({
          tipo: 'merma',
          mensaje: 'Prenda enviada al inventario de outlet/taller por falla sin alterar caja.'
        });
      } else {
        if (prendaEntrante && prendaSaliente) {
          const stockEntranteNuevo = prendaEntrante.stockActual + 1;
          await supabase
            .from('stock_sucursal')
            .upsert(
              {
                variante_id: prendaEntrante.id,
                sucursal_id: sucursalEfectivaId,
                cantidad: stockEntranteNuevo,
                updated_at: new Date().toISOString()
              },
              { onConflict: 'variante_id,sucursal_id' }
            );

          const stockSalienteNuevo = prendaSaliente.stockActual - 1;
          await supabase
            .from('stock_sucursal')
            .upsert(
              {
                variante_id: prendaSaliente.id,
                sucursal_id: sucursalEfectivaId,
                cantidad: stockSalienteNuevo,
                updated_at: new Date().toISOString()
              },
              { onConflict: 'variante_id,sucursal_id' }
            );

          const montoCobrado = diferenciaMonto > 0 ? diferenciaMonto : 0;
          const tipoEtiqueta = motivo === 'cambio_talle' ? 'Cambio de talle' : 'Cambio por prenda';

          const { data: ventaCambio, error: ventaErr } = await supabase
            .from('ventas')
            .insert({
              empresa_id: empresaIdEfectivo || null,
              sucursal_id: sucursalEfectivaId,
              caja_turno_id: cajaActiva?.id || null,
              vendedor_id: usuarioIdEfectivo,
              subtotal: montoCobrado,
              total_final: montoCobrado,
              metodo_pago: metodoPagoDiferencia,
              estado: 'completada'
            })
            .select('id')
            .single();

          if (ventaErr) throw ventaErr;

          if (ventaCambio?.id) {
            await supabase.from('ventas_detalle').insert({
              venta_id: ventaCambio.id,
              variante_id: prendaSaliente.id,
              cantidad: 1,
              precio_unitario_cobrado: montoCobrado,
              costo_unitario_historico: 0,
              subtotal_linea: montoCobrado
            });
          }

          if (empresaIdEfectivo) {
            await registrarAuditoria({
              empresaId: empresaIdEfectivo,
              sucursalId: sucursalEfectivaId,
              usuarioId: usuarioIdEfectivo || undefined,
              usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
              accion: motivo === 'cambio_talle' ? 'CAMBIO_TALLE' : 'CAMBIO_PRENDA',
              detalle: `${tipoEtiqueta}: entró ${prendaEntrante.productoNombre} (${prendaEntrante.color} · Talle ${prendaEntrante.talle}) y salió ${prendaSaliente.productoNombre} (${prendaSaliente.color} · Talle ${prendaSaliente.talle}) · Dif: ${diferenciaMonto === 0 ? '$0' : diferenciaMonto > 0 ? `+$${diferenciaMonto.toLocaleString('es-AR')} (${metodoPagoDiferencia})` : `-$${Math.abs(diferenciaMonto).toLocaleString('es-AR')} a favor`}${observaciones ? ` · Obs: ${observaciones}` : ''}.`
            });
          }

          setResultadoOperacion({
            tipo: 'cambio',
            diferencia: diferenciaMonto,
            mensaje:
              diferenciaMonto === 0
                ? 'Cambio registrado en el turno y en el historial: stock ajustado con saldo $0 en caja.'
                : diferenciaMonto > 0
                ? `Cambio registrado con diferencia cobrada: +$${diferenciaMonto.toLocaleString('es-AR')} en caja.`
                : `Cambio registrado con saldo a favor del cliente: -$${Math.abs(diferenciaMonto).toLocaleString('es-AR')} (Vale / Nota de crédito).`
          });
        }
      }

      setObservaciones('');
      await cargarVariantes();
    } catch (err: any) {
      alert('Error procesando cambio: ' + err.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-2xl font-black uppercase tracking-wide text-white flex items-center gap-2">
          <RefreshCw className="w-6 h-6 text-sky-400" />
          Cambios, Devoluciones & Gestión de Fallas
        </h1>
        <p className="text-sm text-slate-400">
          Reingreso de prendas devueltas, egreso de nuevos talles y control de mermas de taller para{' '}
          <span className="text-sky-400 font-semibold">{sucursalEfectivaNombre}</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <form onSubmit={handleProcesarOperacion} className="space-y-4">
            <div>
              <label className="block text-xs uppercase font-bold text-slate-400 mb-2">Tipo de Trámite</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setMotivo('cambio_talle')}
                  className={`py-2 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                    motivo === 'cambio_talle'
                      ? 'bg-sky-500 border-sky-400 text-slate-950'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  Cambio de Talle
                </button>

                <button
                  type="button"
                  onClick={() => setMotivo('cambio_modelo')}
                  className={`py-2 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                    motivo === 'cambio_modelo'
                      ? 'bg-sky-500 border-sky-400 text-slate-950'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  Cambio por Prenda
                </button>

                <button
                  type="button"
                  onClick={() => setMotivo('falla_merma')}
                  className={`py-2 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                    motivo === 'falla_merma'
                      ? 'bg-rose-600 border-rose-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  Falla / Merma
                </button>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <div className="flex justify-between items-center">
                <label className="block text-xs uppercase font-bold text-slate-400">
                  {motivo === 'falla_merma'
                    ? 'Prenda que se Da de Baja'
                    : 'Prenda Devuelta por el Cliente (Entra al Stock)'}
                </label>
                <span className="text-[10px] text-slate-500 font-mono">
                  {variantesEntrantesFiltradas.length} opciones
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Buscar por nombre, color, talle o código..."
                  value={busquedaEntrante}
                  onChange={(e) => handleBusquedaEntranteChange(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-sky-500 rounded-lg pl-8 pr-8 py-1.5 text-xs text-white focus:outline-none"
                />
                {busquedaEntrante && (
                  <button
                    type="button"
                    onClick={() => setBusquedaEntrante('')}
                    className="absolute right-2.5 top-2 text-slate-500 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={varianteEntranteId}
                onChange={(e) => setVarianteEntranteId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
              >
                {variantesEntrantesFiltradas.length === 0 ? (
                  <option value="">Sin coincidencias para "{busquedaEntrante}"</option>
                ) : (
                  variantesEntrantesFiltradas.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.productoNombre} - {v.color} (Talle {v.talle}) - ${Number(v.precioVenta).toLocaleString()}
                    </option>
                  ))
                )}
              </select>
            </div>

            {motivo !== 'falla_merma' && (
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-xs uppercase font-bold text-slate-400">
                    Nueva Prenda Elegida (Sale del Stock)
                  </label>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {variantesSalientesFiltradas.length} opciones
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Buscar nueva prenda, color, talle o código..."
                    value={busquedaSaliente}
                    onChange={(e) => handleBusquedaSalienteChange(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-sky-500 rounded-lg pl-8 pr-8 py-1.5 text-xs text-white focus:outline-none"
                  />
                  {busquedaSaliente && (
                    <button
                      type="button"
                      onClick={() => setBusquedaSaliente('')}
                      className="absolute right-2.5 top-2 text-slate-500 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  value={varianteSalienteId}
                  onChange={(e) => setVarianteSalienteId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                >
                  {variantesSalientesFiltradas.length === 0 ? (
                    <option value="">Sin coincidencias para "{busquedaSaliente}"</option>
                  ) : (
                    variantesSalientesFiltradas.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.productoNombre} - {v.color} (Talle {v.talle}) - ${Number(v.precioVenta).toLocaleString()} [Stock: {v.stockActual}]
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            {motivo !== 'falla_merma' && diferenciaMonto > 0 && (
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                <label className="block text-xs uppercase font-bold text-slate-400">
                  Forma de Cobro de la Diferencia (+${diferenciaMonto.toLocaleString()})
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['efectivo', 'transferencia', 'tarjeta'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMetodoPagoDiferencia(m)}
                      className={`py-1.5 px-2 rounded border text-xs font-bold capitalize cursor-pointer ${
                        metodoPagoDiferencia === m
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs uppercase font-bold text-slate-400 mb-1">
                Notas / Motivo del Cambio
              </label>
              <input
                type="text"
                placeholder="Ej. Talle M le quedó chico, se lleva L"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={guardando}
              className="w-full bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 text-slate-950 font-black py-3 rounded-lg text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              {guardando ? 'Procesando...' : 'Procesar Operación'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Balance de Caja & Arqueo</h2>

            {motivo === 'falla_merma' ? (
              <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-rose-400 font-bold">
                  <AlertOctagon className="w-4 h-4" /> Baja por Merma / Falla
                </div>
                <p className="text-slate-400">
                  La unidad se descuenta físicamente del perchero y se deriva al sub-inventario de outlet/taller sin alterar los ingresos de caja.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-950 rounded border border-slate-800 flex justify-between">
                  <span className="text-slate-400">Valor Prenda Devuelta:</span>
                  <span className="font-bold text-white">${precioEntrante.toLocaleString()}</span>
                </div>

                <div className="p-3 bg-slate-950 rounded border border-slate-800 flex justify-between">
                  <span className="text-slate-400">Valor Nueva Prenda:</span>
                  <span className="font-bold text-white">${precioSaliente.toLocaleString()}</span>
                </div>

                <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
                  <span className="font-bold uppercase text-[10px] text-slate-400">Resultado en Caja:</span>
                  <p
                    className={`text-xl font-black ${
                      diferenciaMonto === 0
                        ? 'text-emerald-400'
                        : diferenciaMonto > 0
                        ? 'text-sky-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {diferenciaMonto === 0
                      ? 'Saldo $0 (Mano a Mano)'
                      : diferenciaMonto > 0
                      ? `Cobrar +$${diferenciaMonto.toLocaleString()}`
                      : `Saldo a Favor -$${Math.abs(diferenciaMonto).toLocaleString()}`}
                  </p>
                </div>
              </div>
            )}

            {resultadoOperacion && (
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg space-y-1 text-xs">
                <p className="font-bold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Operación Finalizada
                </p>
                <p className="text-slate-300">{resultadoOperacion.mensaje}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};