import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Perfil, Sucursal, CajaTurno, Empresa } from '../types/database';

interface AuthContextType {
  perfil: Perfil | null;
  empresa: Empresa | null;
  sucursalActiva: Sucursal | null;
  sucursales: Sucursal[];
  sucursalesDisponibles: Sucursal[];
  cajaActiva: CajaTurno | null;
  loading: boolean;
  setSucursalActiva: (sucursal: Sucursal | null) => void;
  cambiarSucursal: (sucursalId: string) => void;
  seleccionarSucursal: (sucursalId: string) => void;
  recargarCajaActiva: () => Promise<void>;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const STORAGE_SUCURSAL_PREFIX = 'gemi_sucursal_activa_';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [sucursalActiva, setSucursalActivaState] = useState<Sucursal | null>(null);
  const [cajaActiva, setCajaActiva] = useState<CajaTurno | null>(null);
  const [loading, setLoading] = useState(true);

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

  const setSucursalActiva = (sucursal: Sucursal | null) => {
    setSucursalActivaState(sucursal);
    if (sucursal && empresa?.id) {
      guardarSucursalEnStorage(empresa.id, sucursal.id);
    }
  };

  const cambiarSucursal = (sucursalId: string) => {
    if (!sucursalId) return;
    const encontrada = sucursales.find((s) => s.id === sucursalId);
    if (!encontrada) return;

    setSucursalActivaState(encontrada);
    const empId = encontrada.empresa_id || empresa?.id;
    if (empId) {
      guardarSucursalEnStorage(empId, encontrada.id);
    }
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
        setSucursalActiva,
        cambiarSucursal,
        seleccionarSucursal: cambiarSucursal,
        recargarCajaActiva,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);