import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { BotonTema } from './BotonTema';
import {
  ShoppingBag,
  ArrowLeftRight,
  Bookmark,
  RefreshCcw,
  Boxes,
  Wallet,
  Calendar as CalendarIcon,
  CheckSquare,
  Sparkles,
  Settings,
  LogOut,
  Wifi,
  WifiOff,
  Film,
  LayoutGrid
} from 'lucide-react';

const DEFAULT_ACCESOS = ['/', '/caja', '/catalogo'];

export const Navbar = () => {
  const auth = useAuth();
  const { perfil, empresa, sucursalActiva, cerrarSesion } = auth;
  const location = useLocation();

  const [menuMasAbierto, setMenuMasAbierto] = useState(false);
  const [accesosFijados, setAccesosFijados] = useState<string[]>(DEFAULT_ACCESOS);

  const sucursalesDisponibles: any[] = Array.isArray((auth as any)?.sucursalesDisponibles)
    ? (auth as any).sucursalesDisponibles
    : Array.isArray((auth as any)?.sucursales)
    ? (auth as any).sucursales
    : [];

  const cambiarSucursalFn: ((id: string) => void) | undefined =
    (auth as any)?.cambiarSucursal || (auth as any)?.seleccionarSucursal;

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendientesSincronizar, setPendientesSincronizar] = useState(0);

  // Leer los 3 accesos directos configurados en AdminView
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
    (Boolean((empresa as any)?.modulo_cursos) ||
      Boolean((empresa as any)?.cursos_libre_eleccion) ||
      planTier === 'pro' ||
      esMultisucursal);

  const todasLasSecciones = [
    { path: '/', label: 'POS', icon: ShoppingBag, visible: true },
    { path: '/caja', label: 'Caja', icon: Wallet, visible: true },
    { path: '/catalogo', label: 'Stock', icon: Boxes, visible: true },
    { path: '/reservas', label: 'Señas', icon: Bookmark, visible: (empresa as any)?.modulo_senas !== false },
    { path: '/cambios', label: 'Cambios', icon: RefreshCcw, visible: (empresa as any)?.modulo_cambios !== false },
    {
      path: '/traspasos',
      label: 'Traspasos',
      icon: ArrowLeftRight,
      visible: !esBase && (esMultisucursal || Boolean((empresa as any)?.modulo_traspasos))
    },
    { path: '/tareas', label: 'Tareas', icon: CheckSquare, visible: (empresa as any)?.modulo_tareas !== false },
    { path: '/calendario', label: 'Agenda', icon: CalendarIcon, visible: (empresa as any)?.modulo_calendario !== false },
    { path: '/cursos', label: 'Cursos', icon: Film, visible: tieneModuloCursos }
  ].filter((item) => item.visible);

  // Las 3 secciones elegidas para ir fijas en la barra superior
  const seccionesFijadas = accesosFijados
    .map((ruta) => todasLasSecciones.find((s) => s.path === ruta))
    .filter(Boolean) as typeof todasLasSecciones;

  const accesosFinales =
    seccionesFijadas.length > 0 ? seccionesFijadas : todasLasSecciones.slice(0, 3);

  // El resto de secciones disponibles van dentro del menú compacto "Más"
  const otrasSecciones = todasLasSecciones.filter(
    (s) => !accesosFinales.some((f) => f.path === s.path)
  );

  const verGemiAi = perfil?.rol === 'admin' && !esBase && Boolean((empresa as any)?.modulo_ia);
  const verAdmin = perfil?.rol === 'admin';

  return (
    <nav className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Izquierda: Logo + Nombre + Sucursal */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/logo-gemi.jpeg"
              alt={empresa?.nombre || 'GEMI'}
              className="h-9 w-auto rounded-lg object-contain bg-slate-950"
            />
            <div className="hidden sm:block">
              <span className="font-black text-sm text-white block leading-tight">
                {empresa?.nombre || 'GEMI'}
              </span>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">
                {perfil?.nombre} {perfil?.apellido}
              </span>
            </div>
          </Link>

          {sucursalesDisponibles.length > 0 && cambiarSucursalFn && (
            <select
              value={sucursalActiva?.id || ''}
              onChange={(e) => cambiarSucursalFn(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              {sucursalesDisponibles.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Centro + Derecha en una sola fila: 3 elegidos + Más + GEMI AI + Admin + Modo Claro + Salir */}
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {/* Los 3 accesos directos elegidos */}
          {accesosFinales.map((item) => {
            const Icon = item.icon;
            const activa = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 ${
                  activa
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* Menú desplegable compacto con el resto de secciones (incluyendo Cursos) */}
          {otrasSecciones.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuMasAbierto((prev) => !prev)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  otrasSecciones.some((s) => s.path === location.pathname)
                    ? 'bg-sky-500/15 border-sky-500/40 text-sky-400'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Más</span>
              </button>

              {menuMasAbierto && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuMasAbierto(false)}
                  />
                  <div className="absolute right-0 mt-2 w-48 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-1.5 z-50 space-y-0.5">
                    {otrasSecciones.map((item) => {
                      const Icon = item.icon;
                      const activa = location.pathname === item.path;
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          onClick={() => setMenuMasAbierto(false)}
                          className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${
                            activa
                              ? 'bg-sky-500 text-slate-950'
                              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* GEMI AI fijo */}
          {verGemiAi && (
            <Link
              to="/gemi-ai"
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 ${
                location.pathname === '/gemi-ai'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>GEMI AI</span>
            </Link>
          )}

          {/* Panel Admin fijo */}
          {verAdmin && (
            <Link
              to="/admin"
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 ${
                location.pathname === '/admin'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
          )}

          <div className="h-5 w-px bg-slate-800 mx-0.5 hidden sm:block" />

          {/* Botón Modo Claro / Noche al lado de los accesos */}
          <BotonTema compacto />

          {pendientesSincronizar > 0 && (
            <button
              type="button"
              onClick={sincronizarVentasOffline}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold cursor-pointer"
            >
              Sync ({pendientesSincronizar})
            </button>
          )}

          <span
            title={isOnline ? 'Conectado a internet' : 'Modo offline activo'}
            className={`p-2 rounded-xl border ${
              isOnline
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          </span>

          <button
            type="button"
            onClick={cerrarSesion}
            title="Cerrar sesión"
            className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Salir</span>
          </button>
        </div>
      </div>
    </nav>
  );
};