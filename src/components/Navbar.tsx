import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { BotonTema } from './BotonTema';
import {
  Menu,
  X,
  ShoppingCart,
  DollarSign,
  Boxes,
  Bookmark,
  RefreshCcw,
  ArrowLeftRight,
  CheckSquare,
  Calendar as CalendarIcon,
  Film,
  Sparkles,
  Shield,
  LogOut,
  Wifi,
  WifiOff,
  Store,
  Megaphone,
  Check
} from 'lucide-react';

const DEFAULT_ACCESOS = ['/', '/caja', '/catalogo'];

export const Navbar = () => {
  const {
    perfil,
    empresa,
    sucursalActiva,
    sucursalesDisponibles,
    cambiarSucursal,
    cajaActiva,
    cerrarSesion
  } = useAuth();
  const location = useLocation();

  const [menuAbierto, setMenuAbierto] = useState(false);
  const [accesosFijados, setAccesosFijados] = useState<string[]>(DEFAULT_ACCESOS);

  // Anuncio global con vigencia de 48 horas
  const [anuncioBanner, setAnuncioBanner] = useState<{
    id: string;
    mensaje: string;
    interesados: any[];
  } | null>(null);
  const [enviandoInteres, setEnviandoInteres] = useState(false);
  const [yaMostroInteres, setYaMostroInteres] = useState(false);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendientesSincronizar, setPendientesSincronizar] = useState(0);

  const cargarAnuncioGlobal = async () => {
    try {
      const { data } = await supabase
        .from('saas_anuncios')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!data || !data.activo || !data.mensaje?.trim()) {
        setAnuncioBanner(null);
        return;
      }

      const venceMs = data.vence_en
        ? new Date(data.vence_en).getTime()
        : new Date(data.created_at).getTime() + 48 * 60 * 60 * 1000;

      if (Date.now() >= venceMs) {
        await supabase
          .from('saas_anuncios')
          .update({ activo: false, mensaje: '', interesados: [], vence_en: null })
          .eq('id', data.id);
        setAnuncioBanner(null);
        return;
      }

      const listaInteresados = Array.isArray(data.interesados) ? data.interesados : [];
      setAnuncioBanner({
        id: data.id,
        mensaje: data.mensaje,
        interesados: listaInteresados
      });

      if (empresa?.id) {
        setYaMostroInteres(listaInteresados.some((i: any) => i.empresa_id === empresa.id));
      }
    } catch {
      // Ignorar fallos de red
    }
  };

  useEffect(() => {
    cargarAnuncioGlobal();
    const timer = setInterval(cargarAnuncioGlobal, 30000);
    return () => clearInterval(timer);
  }, [empresa?.id]);

  const handleEstamosInteresados = async () => {
    if (!anuncioBanner || !empresa?.id || yaMostroInteres || enviandoInteres) return;
    setEnviandoInteres(true);

    const actualizado = [
      ...anuncioBanner.interesados,
      {
        empresa_id: empresa.id,
        nombre: empresa.nombre,
        fecha: new Date().toISOString()
      }
    ];

    const { error } = await supabase
      .from('saas_anuncios')
      .update({ interesados: actualizado })
      .eq('id', anuncioBanner.id);

    setEnviandoInteres(false);
    if (!error) {
      setYaMostroInteres(true);
      setAnuncioBanner((prev) => (prev ? { ...prev, interesados: actualizado } : prev));
    }
  };

  const cargarAccesosFijados = () => {
    try {
      const empId = empresa?.id;
      const keysPosibles = [
        empId ? `gemi_accesos_directos_${empId}` : '',
        empId ? `accesos_barra_${empId}` : '',
        'gemi_accesos_directos',
        'accesos_directos_barra'
      ].filter(Boolean);

      for (const k of keysPosibles) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setAccesosFijados(parsed.slice(0, 3));
            return;
          }
        }
      }

      const desdeEmpresa = (empresa as any)?.accesos_barra_superior;
      if (Array.isArray(desdeEmpresa) && desdeEmpresa.length > 0) {
        setAccesosFijados(desdeEmpresa.slice(0, 3));
        return;
      }
    } catch {
      // Fallback a default
    }
    setAccesosFijados(DEFAULT_ACCESOS);
  };

  useEffect(() => {
    cargarAccesosFijados();
    window.addEventListener('storage', cargarAccesosFijados);
    window.addEventListener('gemi_accesos_actualizados', cargarAccesosFijados);
    return () => {
      window.removeEventListener('storage', cargarAccesosFijados);
      window.removeEventListener('gemi_accesos_actualizados', cargarAccesosFijados);
    };
  }, [empresa?.id, (empresa as any)?.accesos_barra_superior]);

  useEffect(() => {
    const actualizarEstadoRed = () => {
      setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    };
    actualizarEstadoRed();
    window.addEventListener('online', actualizarEstadoRed);
    window.addEventListener('offline', actualizarEstadoRed);
    return () => {
      window.removeEventListener('online', actualizarEstadoRed);
      window.removeEventListener('offline', actualizarEstadoRed);
    };
  }, []);

  const verificarColaOffline = () => {
    try {
      const cola = JSON.parse(localStorage.getItem('pos_offline_queue') || '[]');
      setPendientesSincronizar(Array.isArray(cola) ? cola.length : 0);
    } catch {
      setPendientesSincronizar(0);
    }
  };

  useEffect(() => {
    verificarColaOffline();
    const interval = setInterval(verificarColaOffline, 3000);
    window.addEventListener('storage', verificarColaOffline);
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', verificarColaOffline);
    };
  }, []);

  const sincronizarVentasOffline = async () => {
    if (!navigator.onLine) return;
    try {
      const cola = JSON.parse(localStorage.getItem('pos_offline_queue') || '[]');
      if (!Array.isArray(cola) || cola.length === 0) return;

      for (const venta of cola) {
        const { data: ventaInsertada, error: vErr } = await supabase
          .from('ventas')
          .insert({
            empresa_id: venta.empresa_id,
            sucursal_id: venta.sucursal_id,
            caja_turno_id: venta.caja_turno_id,
            vendedor_id: venta.vendedor_id || null,
            cliente_id: venta.cliente_id || null,
            subtotal: venta.subtotal,
            descuento_tipo: venta.descuento_tipo,
            descuento_valor: venta.descuento_valor,
            total_final: venta.total_final,
            metodo_pago: venta.metodo_pago,
            detalles_pago: venta.detalles_pago,
            estado: 'completada',
            created_at: venta.created_at
          })
          .select('id')
          .single();

        if (!vErr && ventaInsertada && Array.isArray(venta.items)) {
          for (const item of venta.items) {
            await supabase.from('ventas_detalle').insert({
              venta_id: ventaInsertada.id,
              variante_id: item.variante_id,
              cantidad: item.cantidad,
              precio_unitario_cobrado: item.precio_unitario,
              costo_unitario_historico: item.costo_unitario,
              subtotal_linea: item.precio_unitario * item.cantidad
            });

            const { data: stockActualData } = await supabase
              .from('stock_sucursal')
              .select('cantidad')
              .eq('variante_id', item.variante_id)
              .eq('sucursal_id', venta.sucursal_id)
              .single();

            const nuevoStock = Math.max(0, (stockActualData?.cantidad || 0) - item.cantidad);
            await supabase
              .from('stock_sucursal')
              .update({ cantidad: nuevoStock, updated_at: new Date().toISOString() })
              .eq('variante_id', item.variante_id)
              .eq('sucursal_id', venta.sucursal_id);
          }
        }
      }

      localStorage.removeItem('pos_offline_queue');
      setPendientesSincronizar(0);
    } catch {
      // Reintenta en el próximo ciclo si falla
    }
  };

  useEffect(() => {
    if (isOnline && pendientesSincronizar > 0) {
      sincronizarVentasOffline();
    }
  }, [isOnline, pendientesSincronizar]);

  const planTier = (empresa as any)?.plan_tier || 'base';
  const esBase = planTier === 'base';
  const esMultisucursal = planTier === 'multisucursal';

  const tieneModuloCursos =
    !esBase &&
    planTier !== 'gratis' &&
    (Boolean((empresa as any)?.modulo_cursos) ||
      Boolean((empresa as any)?.cursos_libre_eleccion) ||
      planTier === 'pro' ||
      esMultisucursal);

  const todasLasSecciones = [
    { path: '/', label: 'Tus Ventas', icon: ShoppingCart, visible: true },
    { path: '/caja', label: 'Tu Caja', icon: DollarSign, visible: true },
    { path: '/catalogo', label: 'Tus Prendas', icon: Boxes, visible: true },
    { path: '/reservas', label: 'Reservas', icon: Bookmark, visible: (empresa as any)?.modulo_senas !== false },
    { path: '/cambios', label: 'Cambios', icon: RefreshCcw, visible: (empresa as any)?.modulo_cambios !== false },
    {
      path: '/traspasos',
      label: 'Mover Stock',
      icon: ArrowLeftRight,
      visible: !esBase && planTier !== 'gratis' && (esMultisucursal || Boolean((empresa as any)?.modulo_traspasos))
    },
    { path: '/tareas', label: 'Tareas', icon: CheckSquare, visible: (empresa as any)?.modulo_tareas !== false },
    { path: '/calendario', label: 'Agenda', icon: CalendarIcon, visible: (empresa as any)?.modulo_calendario !== false },
    { path: '/cursos', label: 'Cursos', icon: Film, visible: tieneModuloCursos }
  ].filter((item) => item.visible);

  const seccionesFijadas = accesosFijados
    .map((ruta) => todasLasSecciones.find((s) => s.path === ruta))
    .filter(Boolean) as typeof todasLasSecciones;

  const accesosFinales =
    seccionesFijadas.length > 0 ? seccionesFijadas : todasLasSecciones.slice(0, 3);

  const verGemiAi = perfil?.rol === 'admin' && !esBase && planTier !== 'gratis' && Boolean((empresa as any)?.modulo_ia);
  const verAdmin = perfil?.rol === 'admin';

  return (
    <>
      {anuncioBanner && (
        <div className="bg-[#FF4500] text-white px-4 py-2 text-xs flex flex-wrap items-center justify-center gap-3 z-40 relative">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <Megaphone className="w-3.5 h-3.5 shrink-0" />
            <span>{anuncioBanner.mensaje}</span>
          </span>

          <button
            type="button"
            disabled={yaMostroInteres || enviandoInteres}
            onClick={handleEstamosInteresados}
            className={`px-3 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors inline-flex items-center gap-1 ${
              yaMostroInteres
                ? 'bg-black/30 text-white/90 cursor-default'
                : 'bg-black text-white hover:bg-zinc-900'
            }`}
          >
            {yaMostroInteres ? (
              <>
                <Check className="w-3 h-3" /> Interés registrado
              </>
            ) : enviandoInteres ? (
              'Enviando...'
            ) : (
              'Estamos interesados'
            )}
          </button>
        </div>
      )}

      <header className="bg-[#121212] border-b border-zinc-800/90 px-4 py-2.5 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
          {/* ESQUINA SUPERIOR IZQUIERDA: Menú hamburguesa + Marca + v1.0 + Sucursal */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMenuAbierto((prev) => !prev)}
              title="Abrir menú de secciones"
              aria-label="Abrir menú de secciones"
              className="w-9 h-9 rounded-xl bg-[#1E1E1E] hover:bg-zinc-800 border border-zinc-800 text-zinc-200 flex items-center justify-center cursor-pointer transition-colors"
            >
              {menuAbierto ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link to="/" className="flex items-center gap-2 shrink-0">
              <span className="font-black tracking-wider text-sm sm:text-base text-white uppercase">
                {empresa?.nombre || 'GEMI'}
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#1E1E1E] text-zinc-400 border border-zinc-800">
                v1.0
              </span>
            </Link>

            {sucursalesDisponibles.length > 1 ? (
              <div className="relative flex items-center">
                <Store className="w-3.5 h-3.5 text-[#FF4500] left-2.5 absolute pointer-events-none" />
                <select
                  value={sucursalActiva?.id || ''}
                  onChange={(e) => cambiarSucursal(e.target.value)}
                  title="Cambiar de sucursal"
                  className="bg-[#1E1E1E] hover:bg-zinc-800 border border-zinc-800 rounded-xl pl-7 pr-3 py-1.5 text-xs font-bold text-zinc-100 focus:outline-none focus:border-[#FF4500] cursor-pointer"
                >
                  {sucursalesDisponibles.map((s) => (
                    <option key={s.id} value={s.id} className="bg-[#1E1E1E] text-white">
                      {s.nombre}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              sucursalActiva?.nombre && (
                <span className="hidden sm:inline-flex items-center gap-1.5 bg-[#1E1E1E] border border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-bold text-zinc-200">
                  <Store className="w-3.5 h-3.5 text-[#FF4500]" />
                  {sucursalActiva.nombre}
                </span>
              )
            )}
          </div>

          {/* CENTRO: 3 accesos elegidos + GEMI AI fijo + Panel Admin fijo + Modo claro fijo */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
            {accesosFinales.map((item) => {
              const Icon = item.icon;
              const activa = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 border ${
                    activa
                      ? 'bg-[#FF4500] text-white border-[#FF4500] shadow-sm shadow-[#FF4500]/30'
                      : 'bg-[#1E1E1E]/80 text-zinc-200 hover:text-white hover:bg-zinc-800 border-zinc-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {verGemiAi && (
              <Link
                to="/gemi-ai"
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 border ${
                  location.pathname === '/gemi-ai'
                    ? 'bg-[#FF4500] text-white border-[#FF4500] shadow-sm shadow-[#FF4500]/30'
                    : 'bg-[#1E1E1E]/80 text-zinc-200 hover:text-white hover:bg-zinc-800 border-zinc-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#FF4500]" />
                <span>GEMI AI</span>
              </Link>
            )}

            {verAdmin && (
              <Link
                to="/admin"
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 border ${
                  location.pathname === '/admin'
                    ? 'bg-[#FF4500] text-white border-[#FF4500] shadow-sm shadow-[#FF4500]/30'
                    : 'bg-[#1E1E1E]/80 text-amber-300 hover:text-white hover:bg-zinc-800 border-amber-500/30'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                <span>Panel Admin</span>
              </Link>
            )}

            <BotonTema compacto className="shrink-0 py-1.5" />
          </div>

          {/* DERECHA: Online + Estado Caja + Usuario/Rol + Salir */}
          <div className="flex items-center gap-2 shrink-0">
            {pendientesSincronizar > 0 && (
              <button
                type="button"
                onClick={sincronizarVentasOffline}
                className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold cursor-pointer"
              >
                Sync ({pendientesSincronizar})
              </button>
            )}

            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                isOnline
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              }`}
            >
              {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {isOnline ? 'Online' : 'Offline'}
            </span>

            <span
              className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                cajaActiva
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${cajaActiva ? 'bg-emerald-400' : 'bg-zinc-500'}`} />
              {cajaActiva ? 'Abierta' : 'Cerrada'}
            </span>

            <div className="hidden sm:block text-right leading-tight">
              <span className="text-xs font-bold text-white block">
                {perfil?.nombre} {perfil?.apellido}
              </span>
              <span className="text-[10px] font-black uppercase text-[#FF4500] block">
                {perfil?.rol === 'admin' ? 'ADMIN' : perfil?.rol || 'USUARIO'}
              </span>
            </div>

            <button
              type="button"
              onClick={cerrarSesion}
              title="Cerrar sesión"
              className="p-2 rounded-xl bg-[#1E1E1E] hover:bg-rose-500/20 border border-zinc-800 text-zinc-400 hover:text-rose-400 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* PANEL DESPLEGABLE DEL MENÚ HAMBURGUESA */}
        {menuAbierto && (
          <>
            <div
              className="fixed inset-0 bg-black/60 z-40"
              onClick={() => setMenuAbierto(false)}
            />
            <aside className="fixed top-0 left-0 bottom-0 w-72 bg-[#161616] border-r border-zinc-800 z-50 p-4 flex flex-col justify-between shadow-2xl">
              <div className="space-y-4 overflow-y-auto">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div>
                    <span className="font-black text-sm text-white block">
                      {empresa?.nombre || 'GEMI'}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      {sucursalActiva?.nombre || 'Todas las secciones'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMenuAbierto(false)}
                    className="p-1.5 rounded-lg bg-[#1E1E1E] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {sucursalesDisponibles.length > 1 && (
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-black uppercase tracking-wider text-zinc-400">
                      Sucursal Activa
                    </label>
                    <select
                      value={sucursalActiva?.id || ''}
                      onChange={(e) => cambiarSucursal(e.target.value)}
                      className="w-full bg-[#1E1E1E] border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-[#FF4500]"
                    >
                      {sucursalesDisponibles.map((s) => (
                        <option key={s.id} value={s.id} className="bg-[#1E1E1E] text-white">
                          {s.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  {todasLasSecciones.map((item) => {
                    const Icon = item.icon;
                    const activa = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setMenuAbierto(false)}
                        className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors ${
                          activa
                            ? 'bg-[#FF4500] text-white'
                            : 'text-zinc-300 hover:bg-[#1E1E1E] hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}

                  {verGemiAi && (
                    <Link
                      to="/gemi-ai"
                      onClick={() => setMenuAbierto(false)}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors ${
                        location.pathname === '/gemi-ai'
                          ? 'bg-[#FF4500] text-white'
                          : 'text-zinc-300 hover:bg-[#1E1E1E] hover:text-white'
                      }`}
                    >
                      <Sparkles className="w-4 h-4 text-[#FF4500]" />
                      <span>GEMI AI</span>
                    </Link>
                  )}

                  {verAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuAbierto(false)}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors ${
                        location.pathname === '/admin'
                          ? 'bg-[#FF4500] text-white'
                          : 'text-amber-300 hover:bg-[#1E1E1E]'
                      }`}
                    >
                      <Shield className="w-4 h-4 text-amber-400" />
                      <span>Panel Admin</span>
                    </Link>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-800 flex items-center justify-between gap-2">
                <BotonTema />
                <button
                  type="button"
                  onClick={() => {
                    setMenuAbierto(false);
                    cerrarSesion();
                  }}
                  className="px-3 py-2 rounded-xl bg-[#1E1E1E] hover:bg-rose-500/20 text-xs font-bold text-zinc-300 hover:text-rose-400 flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Salir
                </button>
              </div>
            </aside>
          </>
        )}
      </header>
    </>
  );
};