import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Store, Warehouse, Loader2 } from 'lucide-react';
import type { Perfil, Sucursal, CajaTurno, Empresa } from '../types/database';

interface AuthContextType {
  perfil: Perfil | null;
  empresa: Empresa | null;
  sucursalActiva: Sucursal | null;
  sucursales: Sucursal[];
  sucursalesDisponibles: Sucursal[];
  cajaActiva: CajaTurno | null;
  loading: boolean;
  cambiandoSucursal: boolean;
  setSucursalActiva: (sucursal: Sucursal | null) => void;
  cambiarSucursal: (sucursalId: string) => void;
  seleccionarSucursal: (sucursalId: string) => void;
  recargarCajaActiva: () => Promise<void>;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const STORAGE_SUCURSAL_PREFIX = 'gemi_sucursal_activa_';

const esDepositoPorNombre = (nombre?: string) => {
  if (!nombre) return false;
  const normalizado = nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return normalizado.includes('deposito');
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [sucursalActiva, setSucursalActivaState] = useState<Sucursal | null>(null);
  const [cajaActiva, setCajaActiva] = useState<CajaTurno | null>(null);
  const [loading, setLoading] = useState(true);

  const [cambiandoSucursal, setCambiandoSucursal] = useState(false);
  const [textoTransicion, setTextoTransicion] = useState('');
  const [transicionEsDeposito, setTransicionEsDeposito] = useState(false);
  const timeoutTransicionRef = useRef<number | null>(null);

  const guardarSucursalEnStorage = (empresaId: string, sucursalId: string) => {
    try {
      localStorage.setItem(`${STORAGE_SUCURSAL_PREFIX}${empresaId}`, sucursalId);
    } catch {
      // Ignorar errores de almacenamiento en navegadores restringidos
    }
  };

  const leerSucursalEnStorage = (empresaId: string): string | null => {
    try {
      return localStorage.getItem(`${STORAGE_SUCURSAL_PREFIX}${empresaId}`);
    } catch {
      return null;
    }
  };

  const dispararAnimacionSucursal = (sucursal: Sucursal) => {
    if (timeoutTransicionRef.current) {
      window.clearTimeout(timeoutTransicionRef.current);
    }
    const esDep = esDepositoPorNombre(sucursal.nombre);
    setTransicionEsDeposito(esDep);
    setTextoTransicion(
      esDep
        ? `Abriendo depósito ${sucursal.nombre}...`
        : `Abriendo sucursal ${sucursal.nombre}...`
    );
    setCambiandoSucursal(true);

    timeoutTransicionRef.current = window.setTimeout(() => {
      setCambiandoSucursal(false);
    }, 1500);
  };

  useEffect(() => {
    return () => {
      if (timeoutTransicionRef.current) {
        window.clearTimeout(timeoutTransicionRef.current);
      }
    };
  }, []);

  const setSucursalActiva = (sucursal: Sucursal | null) => {
    const previaId = sucursalActiva?.id;
    setSucursalActivaState(sucursal);
    if (sucursal) {
      const empId = sucursal.empresa_id || empresa?.id;
      if (empId) {
        guardarSucursalEnStorage(empId, sucursal.id);
      }
      if (previaId && previaId !== sucursal.id) {
        dispararAnimacionSucursal(sucursal);
      }
    }
  };

  const cambiarSucursal = (sucursalId: string) => {
    if (!sucursalId) return;
    if (sucursalActiva?.id === sucursalId) return;

    const encontrada = sucursales.find((s) => s.id === sucursalId);
    if (!encontrada) return;

    setSucursalActivaState(encontrada);
    const empId = encontrada.empresa_id || empresa?.id;
    if (empId) {
      guardarSucursalEnStorage(empId, encontrada.id);
    }
    dispararAnimacionSucursal(encontrada);
  };

  const limpiarCacheLocal = () => {
    try {
      const clavesABorrar: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          (key.startsWith('pos_cache_') || key.startsWith(STORAGE_SUCURSAL_PREFIX))
        ) {
          clavesABorrar.push(key);
        }
      }
      clavesABorrar.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignorar errores de almacenamiento en navegadores restringidos
    }
  };

  const cargarPerfilYEntorno = async (userId: string) => {
    const { data: perf } = await supabase
      .from('perfiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (!perf) return;

    setPerfil(perf as Perfil);

    if (perf.empresa_id) {
      const { data: empData } = await supabase
        .from('empresas')
        .select('*')
        .eq('id', perf.empresa_id)
        .maybeSingle();

      if (empData) setEmpresa(empData as Empresa);

      const { data: sucsEmpresa } = await supabase
        .from('sucursales')
        .select('*')
        .eq('empresa_id', perf.empresa_id)
        .order('nombre');

      const listaSucs = (sucsEmpresa as Sucursal[]) || [];
      setSucursales(listaSucs);

      if (listaSucs.length > 0) {
        const guardadaId = leerSucursalEnStorage(perf.empresa_id);
        const sucGuardada = guardadaId ? listaSucs.find((s) => s.id === guardadaId) : undefined;
        const sucAsignada = perf.sucursal_id ? listaSucs.find((s) => s.id === perf.sucursal_id) : undefined;

        const elegida = sucGuardada || sucAsignada || listaSucs[0];
        setSucursalActivaState(elegida);
        guardarSucursalEnStorage(perf.empresa_id, elegida.id);
      } else {
        setSucursalActivaState(null);
      }
    } else {
      setSucursales([]);
      setSucursalActivaState(null);
    }
  };

  const recargarCajaActiva = async () => {
    if (!sucursalActiva?.id) {
      setCajaActiva(null);
      return;
    }
    const { data } = await supabase
      .from('cajas_turnos')
      .select('*')
      .eq('sucursal_id', sucursalActiva.id)
      .eq('estado', 'abierta')
      .order('fecha_apertura', { ascending: false })
      .limit(1)
      .maybeSingle();

    setCajaActiva((data as CajaTurno) || null);
  };

  useEffect(() => {
    async function inicializar() {
      setLoading(true);

      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        await cargarPerfilYEntorno(session.user.id);
      } else {
        setPerfil(null);
        setEmpresa(null);
        setSucursales([]);
        setSucursalActivaState(null);
      }

      setLoading(false);
    }

    inicializar();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await cargarPerfilYEntorno(session.user.id);
      } else {
        setPerfil(null);
        setEmpresa(null);
        setSucursales([]);
        setSucursalActivaState(null);
        setCajaActiva(null);
      }
      setLoading(false);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    recargarCajaActiva();
  }, [sucursalActiva?.id]);

  const cerrarSesion = async () => {
    limpiarCacheLocal();
    await supabase.auth.signOut();
    setPerfil(null);
    setEmpresa(null);
    setSucursales([]);
    setSucursalActivaState(null);
    setCajaActiva(null);
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider
      value={{
        perfil,
        empresa,
        sucursalActiva,
        sucursales,
        sucursalesDisponibles: sucursales,
        cajaActiva,
        loading,
        cambiandoSucursal,
        setSucursalActiva,
        cambiarSucursal,
        seleccionarSucursal: cambiarSucursal,
        recargarCajaActiva,
        cerrarSesion,
      }}
    >
      {children}

      {cambiandoSucursal && (
        <div className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-[#181818] border border-zinc-800 rounded-3xl px-7 py-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-[#FF4500]/15 border border-[#FF4500]/40 text-[#FF4500] flex items-center justify-center mx-auto animate-pulse">
              {transicionEsDeposito ? (
                <Warehouse className="w-7 h-7" />
              ) : (
                <Store className="w-7 h-7" />
              )}
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#FF4500]">
                {empresa?.nombre || 'GEMI'}
              </p>
              <h3 className="text-base font-black text-white">
                {textoTransicion}
              </h3>
            </div>

            <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
              <div className="h-full bg-[#FF4500] rounded-full animate-pulse w-full" />
            </div>

            <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF4500]" />
              <span>Actualizando mostrador y stock...</span>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);