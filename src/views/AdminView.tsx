import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { registrarAuditoria } from '../lib/auditoria';
import type { Sucursal, IntegracionEcommerce } from '../types/database';
import {
  BarChart3,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Clock,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  CalendarDays,
  Percent,
  Receipt,
  Eye,
  Edit2,
  Trash2,
  Check,
  X,
  ExternalLink,
  ArrowLeftRight,
  Search,
  Calendar,
  WalletCards,
  Ban,
  KeyRound,
  History,
  Phone,
  Pin,
  ShoppingCart,
  BookmarkCheck,
  RotateCcw,
  Boxes,
  CheckSquare,
  Globe,
  RefreshCw,
  Truck,
  Plus,
  MessageCircle,
  CheckCircle2,
  UserPlus,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const HORAS_JORNADA = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const RUTA_POR_ACCESO: Record<string, string> = {
  ventas: '/',
  caja: '/caja',
  reservas: '/reservas',
  cambios: '/cambios',
  catalogo: '/catalogo',
  traspasos: '/traspasos',
  tareas: '/tareas',
  calendario: '/calendario'
};

const LIMITE_FILAS_PRENDAS_SUCURSAL = 8;

interface MetricaMes {
  anio: number;
  mes: number;
  totalVentas: number;
  totalPrendas: number;
}

interface ProveedorItem {
  id: string;
  empresa_id: string;
  nombre: string;
  telefono_whatsapp: string | null;
  alias_cbu: string | null;
  es_concesion: boolean;
  porcentaje_defecto: number;
  activo: boolean;
}

export const AdminView = () => {
  const { perfil, empresa } = useAuth();
  const esAdmin = perfil?.rol === 'admin' || Boolean((perfil as any)?.es_superadmin);
  const esEncargado = perfil?.rol === 'encargado';

  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [filtroSucursal, setFiltroSucursal] = useState<string>('todas');

  const [ventas, setVentas] = useState<any[]>([]);
  const [reservasAdmin, setReservasAdmin] = useState<any[]>([]);
  const [detallesVenta, setDetallesVenta] = useState<any[]>([]);
  const [productosConStock, setProductosConStock] = useState<any[]>([]);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [todosLosTraspasos, setTodosLosTraspasos] = useState<any[]>([]);
  const [turnosCaja, setTurnosCaja] = useState<any[]>([]);
  const [logsAuditoria, setLogsAuditoria] = useState<any[]>([]);

  // Proveedores & Concesiones (edición en el mismo renglón, sin % fijo en proveedor)
  const [proveedores, setProveedores] = useState<ProveedorItem[]>([]);
  const [liquidaciones, setLiquidaciones] = useState<any[]>([]);
  const [provNombre, setProvNombre] = useState('');
  const [provWhatsapp, setProvWhatsapp] = useState('');
  const [provAlias, setProvAlias] = useState('');
  const [provEsConcesion, setProvEsConcesion] = useState(true);
  const [guardandoProv, setGuardandoProv] = useState(false);

  const [filaEditandoId, setFilaEditandoId] = useState<string | null>(null);
  const [filaNombre, setFilaNombre] = useState('');
  const [filaWhatsapp, setFilaWhatsapp] = useState('');
  const [filaAlias, setFilaAlias] = useState('');
  const [filaEsConcesion, setFilaEsConcesion] = useState(false);
  const [guardandoFilaId, setGuardandoFilaId] = useState<string | null>(null);

  // Accesos rápidos configurables de la barra superior (máximo 3)
  const [accesosRapidos, setAccesosRapidos] = useState<string[]>(['ventas', 'caja', 'catalogo']);
  const [guardandoAccesos, setGuardandoAccesos] = useState(false);

  // Integraciones E-Commerce (Tiendanube + API Web Propia)
  const [integracion, setIntegracion] = useState<IntegracionEcommerce | null>(null);
  const [sincronizandoTn, setSincronizandoTn] = useState(false);
  const [copiadoApiKey, setCopiadoApiKey] = useState(false);

  // Gestión de Personal: alta desde panel + edición en fila (nombre, apellido, rol, teléfono)
  const [editandoUserId, setEditandoUserId] = useState<string | null>(null);
  const [userNombreTemp, setUserNombreTemp] = useState<string>('');
  const [userApellidoTemp, setUserApellidoTemp] = useState<string>('');
  const [userRolTemp, setUserRolTemp] = useState<string>('vendedor');
  const [userTelTemp, setUserTelTemp] = useState<string>('');
  const [guardandoUserId, setGuardandoUserId] = useState<string | null>(null);
  const [eliminandoUserId, setEliminandoUserId] = useState<string | null>(null);

  const [nuevoEmpNombre, setNuevoEmpNombre] = useState<string>('');
  const [nuevoEmpApellido, setNuevoEmpApellido] = useState<string>('');
  const [nuevoEmpEmail, setNuevoEmpEmail] = useState<string>('');
  const [nuevoEmpPassword, setNuevoEmpPassword] = useState<string>('');
  const [nuevoEmpTelefono, setNuevoEmpTelefono] = useState<string>('');
  const [nuevoEmpRol, setNuevoEmpRol] = useState<'admin' | 'encargado' | 'vendedor'>('vendedor');
  const [nuevoEmpSucursalId, setNuevoEmpSucursalId] = useState<string>('');
  const [creandoEmpleado, setCreandoEmpleado] = useState<boolean>(false);

  // Configuración de seguridad de descuentos
  const [maxDescuentoPct, setMaxDescuentoPct] = useState<number>(10);
  const [pinAdmin, setPinAdmin] = useState<string>('1234');
  const [guardandoSeguridad, setGuardandoSeguridad] = useState(false);

  const [busquedaMatrizStock, setBusquedaMatrizStock] = useState<string>('');
  const [verTodasPrendasSucursal, setVerTodasPrendasSucursal] = useState<boolean>(false);

  const anioActual = new Date().getFullYear();
  const [anioSeleccionado, setAnioSeleccionado] = useState<number>(anioActual);
  const [filtroFechaHistorial, setFiltroFechaHistorial] = useState<string>('');
  const [busquedaTextoHistorial, setBusquedaTextoHistorial] = useState<string>('');
  const [mesFiltroActivo, setMesFiltroActivo] = useState<number | null>(null);

  const [ventaSeleccionada, setVentaSeleccionada] = useState<any | null>(null);
  const [editandoMetodo, setEditandoMetodo] = useState<boolean>(false);
  const [nuevoMetodoPago, setNuevoMetodoPago] = useState<string>('');
  const [anulandoVenta, setAnulandoVenta] = useState<boolean>(false);

  useEffect(() => {
    if (esEncargado && perfil?.sucursal_id && filtroSucursal === 'todas') {
      setFiltroSucursal(perfil.sucursal_id);
    }
  }, [esEncargado, perfil?.sucursal_id, filtroSucursal]);

  useEffect(() => {
    if (esAdmin || esEncargado) {
      cargarDatosAdmin();
    }
  }, [filtroSucursal, empresa?.id, esAdmin, esEncargado]);

  useEffect(() => {
    if (!esAdmin) return;
    const params = new URLSearchParams(window.location.search);
    const codeTn = params.get('code');
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;

    if (codeTn && empresaIdEfectivo) {
      window.history.replaceState({}, '', '/admin');
      supabase.functions
        .invoke('tiendanube-sync', {
          body: { action: 'oauth_callback', empresa_id: empresaIdEfectivo, code: codeTn },
        })
        .then(({ data, error }) => {
          if (error || data?.error) {
            alert('Error conectando Tiendanube: ' + (data?.error || error?.message));
          } else {
            alert(`¡Tienda "${data.store_name}" conectada con éxito! Elegí la sucursal de stock y tocá Sincronizar.`);
            cargarDatosAdmin();
          }
        });
    }
  }, [empresa?.id, perfil?.empresa_id, esAdmin]);

  const cargarDatosAdmin = async () => {
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;

    let querySucs = supabase.from('sucursales').select('*').order('nombre');
    if (empresaIdEfectivo) {
      querySucs = querySucs.eq('empresa_id', empresaIdEfectivo);
    }
    const { data: sucs } = await querySucs;
    if (sucs) {
      setSucursales(sucs as Sucursal[]);
      if (!nuevoEmpSucursalId && sucs.length > 0) {
        setNuevoEmpSucursalId(sucs[0].id);
      }
    }

    let queryVentas = supabase
      .from('ventas')
      .select(`
        *,
        sucursales (nombre),
        perfiles (nombre, apellido),
        clientes (nombre, telefono_whatsapp),
        ventas_detalle (
          id,
          variante_id,
          cantidad,
          precio_unitario_cobrado,
          costo_unitario_historico,
          subtotal_linea,
          es_concesion,
          tipo_concesion,
          monto_concesion_fijo,
          proveedor_id,
          porcentaje_concesion,
          monto_concesion,
          monto_local,
          variantes (
            color,
            talles_catalogo (etiqueta),
            productos (nombre, es_concesion, tipo_concesion, monto_concesion_fijo, proveedor_id, porcentaje_concesion)
          )
        )
      `)
      .order('created_at', { ascending: false });

    if (empresaIdEfectivo) {
      queryVentas = queryVentas.eq('empresa_id', empresaIdEfectivo);
    }

    if (filtroSucursal !== 'todas') {
      queryVentas = queryVentas.eq('sucursal_id', filtroSucursal);
    }

    const { data: ventasData } = await queryVentas;
    if (ventasData) setVentas(ventasData);

    let queryDetalles = supabase
      .from('ventas_detalle')
      .select('*, ventas!inner(empresa_id, sucursal_id, created_at, estado), variantes (productos (nombre, precio_costo, precio_venta, es_concesion, tipo_concesion, monto_concesion_fijo, proveedor_id, porcentaje_concesion))')
      .eq('ventas.estado', 'completada');

    if (empresaIdEfectivo) {
      queryDetalles = queryDetalles.eq('ventas.empresa_id', empresaIdEfectivo);
    }

    const { data: detallesData } = await queryDetalles;

    let detallesFiltrados = detallesData || [];
    if (filtroSucursal !== 'todas') {
      detallesFiltrados = detallesFiltrados.filter((d: any) => d.ventas?.sucursal_id === filtroSucursal);
    }
    setDetallesVenta(detallesFiltrados);

    let queryProds = supabase
      .from('productos')
      .select(`
        id,
        nombre,
        precio_costo,
        precio_venta,
        es_concesion,
        tipo_concesion,
        monto_concesion_fijo,
        proveedor_id,
        porcentaje_concesion,
        variantes (
          id,
          color,
          talles_catalogo (etiqueta, tipo_curva),
          stock_sucursal (cantidad, sucursal_id)
        )
      `)
      .eq('activo', true)
      .order('nombre');

    if (empresaIdEfectivo) {
      queryProds = queryProds.eq('empresa_id', empresaIdEfectivo);
    }

    const { data: prodsStock } = await queryProds;
    if (prodsStock) setProductosConStock(prodsStock);

    let queryTraspasos = supabase
      .from('traspasos')
      .select(`
        *,
        sucursal_origen:sucursal_origen_id (nombre),
        sucursal_destino:sucursal_destino_id (nombre),
        usuario_emisor:usuario_emisor_id (nombre, apellido),
        usuario_receptor:usuario_receptor_id (nombre, apellido),
        traspasos_detalle (
          cantidad_enviada,
          variantes (
            color,
            talles_catalogo (etiqueta),
            productos (nombre)
          )
        )
      `)
      .order('created_at', { ascending: false });

    if (empresaIdEfectivo) {
      queryTraspasos = queryTraspasos.eq('empresa_id', empresaIdEfectivo);
    }

    const { data: traspasosData } = await queryTraspasos;

    if (traspasosData) {
      if (filtroSucursal !== 'todas') {
        setTodosLosTraspasos(
          traspasosData.filter(
            (t: any) => t.sucursal_origen_id === filtroSucursal || t.sucursal_destino_id === filtroSucursal
          )
        );
      } else {
        setTodosLosTraspasos(traspasosData);
      }
    }

    let queryTurnos = supabase
      .from('cajas_turnos')
      .select(`
        *,
        sucursales (nombre),
        usuario_apertura:vendedor_id (nombre, apellido),
        usuario_cierre:usuario_cierre_id (nombre, apellido)
      `)
      .order('fecha_apertura', { ascending: false })
      .limit(50);

    if (empresaIdEfectivo) {
      queryTurnos = queryTurnos.eq('empresa_id', empresaIdEfectivo);
    }

    if (filtroSucursal !== 'todas') {
      queryTurnos = queryTurnos.eq('sucursal_id', filtroSucursal);
    }

    const { data: turnosData } = await queryTurnos;
    if (turnosData) setTurnosCaja(turnosData);

    // Datos exclusivos de Admin
    if (esAdmin && empresaIdEfectivo) {
      const { data: empData } = await supabase
        .from('empresas')
        .select('max_descuento_vendedor_pct, pin_autorizacion_admin, accesos_rapidos')
        .eq('id', empresaIdEfectivo)
        .single();

      if (empData) {
        setMaxDescuentoPct(Number(empData.max_descuento_vendedor_pct ?? 10));
        setPinAdmin(empData.pin_autorizacion_admin || '1234');
        if (Array.isArray(empData.accesos_rapidos) && empData.accesos_rapidos.length > 0) {
          setAccesosRapidos(empData.accesos_rapidos.slice(0, 3));
        } else {
          try {
            const rawLocal =
              localStorage.getItem(`gemi_accesos_directos_${empresaIdEfectivo}`) ||
              localStorage.getItem('gemi_accesos_directos');
            if (rawLocal) {
              const rutas = JSON.parse(rawLocal) as string[];
              const ids = rutas
                .map((r) => Object.entries(RUTA_POR_ACCESO).find(([, path]) => path === r)?.[0] || r)
                .filter(Boolean)
                .slice(0, 3);
              if (ids.length > 0) setAccesosRapidos(ids);
            }
          } catch {
            // Ignorar error de parseo
          }
        }
      }

      const [resProvs, resLiqs] = await Promise.all([
        supabase
          .from('proveedores')
          .select('*')
          .eq('empresa_id', empresaIdEfectivo)
          .eq('activo', true)
          .order('nombre'),
        supabase
          .from('liquidaciones_concesion')
          .select('*')
          .eq('empresa_id', empresaIdEfectivo)
      ]);

      if (resProvs.data) setProveedores(resProvs.data as ProveedorItem[]);
      if (resLiqs.data) setLiquidaciones(resLiqs.data);

      let { data: integData } = await supabase
        .from('integraciones_ecommerce')
        .select('*')
        .eq('empresa_id', empresaIdEfectivo)
        .maybeSingle();

      if (!integData) {
        const { data: nuevaInteg } = await supabase
          .from('integraciones_ecommerce')
          .insert({ empresa_id: empresaIdEfectivo })
          .select()
          .single();
        integData = nuevaInteg;
      }
      if (integData) setIntegracion(integData as IntegracionEcommerce);

      const { data: logsData } = await supabase
        .from('auditoria_logs')
        .select('*')
        .eq('empresa_id', empresaIdEfectivo)
        .order('created_at', { ascending: false })
        .limit(100);

      if (logsData) setLogsAuditoria(logsData);

      let queryReservas = supabase
        .from('reservas')
        .select(`
          *,
          clientes (nombre, telefono_whatsapp),
          reservas_detalle (
            cantidad,
            precio_unitario,
            variantes (
              color,
              talles_catalogo (etiqueta),
              productos (nombre)
            )
          )
        `)
        .eq('empresa_id', empresaIdEfectivo)
        .order('created_at', { ascending: false })
        .limit(100);

      if (filtroSucursal !== 'todas') {
        queryReservas = queryReservas.eq('sucursal_id', filtroSucursal);
      }

      const { data: resData } = await queryReservas;
      if (resData) setReservasAdmin(resData);

      let queryUsers = supabase
        .from('perfiles')
        .select('*, sucursales (nombre)')
        .order('created_at', { ascending: false });

      if (empresaIdEfectivo) {
        queryUsers = queryUsers.eq('empresa_id', empresaIdEfectivo);
      }

      const { data: usersData } = await queryUsers;
      if (usersData) setUsuarios(usersData);
    }
  };

  if (!esAdmin && !esEncargado) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center space-y-2">
          <h2 className="text-base font-black uppercase text-white">Acceso Restringido</h2>
          <p className="text-xs text-slate-400">
            Esta sección está habilitada únicamente para Administradores y Encargados.
          </p>
        </div>
      </div>
    );
  }

  const obtenerContextoAuditoriaTicket = (ticket: any) => {
    const tMs = new Date(ticket.created_at).getTime();

    const logCercano = logsAuditoria.find((l: any) => {
      const lMs = new Date(l.created_at).getTime();
      return Math.abs(lMs - tMs) <= 2 * 60 * 1000;
    });

    const reservaCercana = reservasAdmin.find((r: any) => {
      const rMs = new Date(r.created_at).getTime();
      const coincideMonto =
        Math.abs(Number(r.monto_senia || 0) - Number(ticket.total_final || 0)) < 1 ||
        Math.abs(Number(r.saldo_pendiente || 0) - Number(ticket.total_final || 0)) < 1;
      return Math.abs(rMs - tMs) <= 2 * 60 * 1000 || coincideMonto;
    });

    return { logCercano, reservaCercana };
  };

  const handleCrearProveedor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!esAdmin) return;
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    if (!empresaIdEfectivo || !provNombre.trim()) return;

    setGuardandoProv(true);

    const { error } = await supabase.from('proveedores').insert({
      empresa_id: empresaIdEfectivo,
      nombre: provNombre.trim(),
      telefono_whatsapp: provWhatsapp.trim() || null,
      alias_cbu: provAlias.trim() || null,
      es_concesion: provEsConcesion,
      porcentaje_defecto: 0,
      activo: true
    });

    setGuardandoProv(false);

    if (error) {
      alert('Error agregando proveedor: ' + error.message);
      return;
    }

    setProvNombre('');
    setProvWhatsapp('');
    setProvAlias('');
    setProvEsConcesion(true);
    await cargarDatosAdmin();
  };

  const iniciarEdicionEnFila = (prov: ProveedorItem) => {
    setFilaEditandoId(prov.id);
    setFilaNombre(prov.nombre);
    setFilaWhatsapp(prov.telefono_whatsapp || '');
    setFilaAlias(prov.alias_cbu || '');
    setFilaEsConcesion(Boolean(prov.es_concesion));
  };

  const cancelarEdicionEnFila = () => {
    setFilaEditandoId(null);
  };

  const handleGuardarEdicionEnFila = async (provId: string) => {
    if (!esAdmin || !filaNombre.trim()) {
      if (!filaNombre.trim()) alert('El nombre del proveedor no puede estar vacío.');
      return;
    }

    setGuardandoFilaId(provId);

    const { error } = await supabase
      .from('proveedores')
      .update({
        nombre: filaNombre.trim(),
        telefono_whatsapp: filaWhatsapp.trim() || null,
        alias_cbu: filaAlias.trim() || null,
        es_concesion: filaEsConcesion
      })
      .eq('id', provId);

    setGuardandoFilaId(null);

    if (error) {
      alert('Error guardando cambios del proveedor: ' + error.message);
      return;
    }

    setFilaEditandoId(null);
    await cargarDatosAdmin();
  };

  const handleEliminarProveedor = async (prov: ProveedorItem) => {
    if (!esAdmin) return;
    if (!confirm(`¿Dar de baja al proveedor "${prov.nombre}"?`)) return;
    const { error } = await supabase.from('proveedores').update({ activo: false }).eq('id', prov.id);
    if (error) {
      alert('Error al eliminar proveedor: ' + error.message);
      return;
    }
    if (filaEditandoId === prov.id) setFilaEditandoId(null);
    await cargarDatosAdmin();
  };

  const resumenConcesiones = proveedores
    .filter((p) => p.es_concesion)
    .map((prov) => {
      let brutoVendido = 0;
      let montoConcesionAcumulado = 0;
      let unidadesVendidas = 0;

      detallesVenta.forEach((d: any) => {
        const prod = d.variantes?.productos;
        const esConc = Boolean(d.es_concesion || prod?.es_concesion);
        const provIdDet = d.proveedor_id || prod?.proveedor_id;
        if (esConc && provIdDet === prov.id) {
          const subtotalLinea = Number(d.subtotal_linea || 0);
          const cant = Number(d.cantidad || 0);
          const tipoConc = d.tipo_concesion || prod?.tipo_concesion || 'porcentaje';
          let calcConc = 0;

          if (d.monto_concesion !== null && d.monto_concesion !== undefined && Number(d.monto_concesion) > 0) {
            calcConc = Number(d.monto_concesion);
          } else if (tipoConc === 'monto_fijo') {
            const fijo = Number(d.monto_concesion_fijo ?? prod?.monto_concesion_fijo ?? 0);
            calcConc = fijo * cant;
          } else {
            const pct = Number(d.porcentaje_concesion ?? prod?.porcentaje_concesion ?? 0);
            calcConc = (subtotalLinea * pct) / 100;
          }

          brutoVendido += subtotalLinea;
          montoConcesionAcumulado += calcConc;
          unidadesVendidas += cant;
        }
      });

      const totalLiquidadoProv = liquidaciones
        .filter((l) => l.proveedor_id === prov.id)
        .reduce((acc, l) => acc + Number(l.monto_liquidado || 0), 0);

      const saldoPendiente = Math.max(0, montoConcesionAcumulado - totalLiquidadoProv);

      return {
        proveedor: prov,
        unidadesVendidas,
        brutoVendido,
        montoConcesionAcumulado,
        totalLiquidadoProv,
        saldoPendiente
      };
    });

  const totalConcesionPendienteGlobal = resumenConcesiones.reduce(
    (acc, r) => acc + r.saldoPendiente,
    0
  );

  const handleLiquidarProveedor = async (item: (typeof resumenConcesiones)[number]) => {
    if (!esAdmin) return;
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    if (!empresaIdEfectivo || item.saldoPendiente <= 0) return;

    const ok = window.confirm(
      `¿Registrar liquidación de $${Math.round(item.saldoPendiente).toLocaleString('es-AR')} a ${item.proveedor.nombre}?`
    );
    if (!ok) return;

    const { error } = await supabase.from('liquidaciones_concesion').insert({
      empresa_id: empresaIdEfectivo,
      proveedor_id: item.proveedor.id,
      monto_liquidado: item.saldoPendiente,
      observacion: `Liquidación de ${item.unidadesVendidas} unid. vendidas`
    });

    if (error) {
      alert('Error registrando liquidación: ' + error.message);
      return;
    }

    await registrarAuditoria({
      empresaId: empresaIdEfectivo,
      usuarioId: perfil?.id,
      usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
      accion: 'CONCESION_LIQUIDADA',
      detalle: `Se liquidaron $${Math.round(item.saldoPendiente).toLocaleString('es-AR')} al concesionante ${item.proveedor.nombre}.`
    });

    cargarDatosAdmin();
  };

  const construirLinkWhatsappConcesion = (item: (typeof resumenConcesiones)[number]) => {
    const tel = (item.proveedor.telefono_whatsapp || '').replace(/\D/g, '');
    if (!tel) return '';
    const telAr = tel.startsWith('54') ? tel : `549${tel.replace(/^0+/, '')}`;
    const texto = [
      `Hola ${item.proveedor.nombre}! Te compartimos el detalle de ventas en concesión de *${empresa?.nombre || 'GEMI'}*:`,
      `• Unidades vendidas: ${item.unidadesVendidas}`,
      `• Total vendido: $${Math.round(item.brutoVendido).toLocaleString('es-AR')}`,
      `• Correspondiente a concesión: $${Math.round(item.montoConcesionAcumulado).toLocaleString('es-AR')}`,
      `• Saldo pendiente a liquidar: $${Math.round(item.saldoPendiente).toLocaleString('es-AR')}`,
      item.proveedor.alias_cbu ? `• Alias / CBU registrado: ${item.proveedor.alias_cbu}` : null
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${telAr}?text=${encodeURIComponent(texto)}`;
  };

  const handleConectarTiendanube = () => {
    const clientId = '55006';
    window.location.href = `https://www.tiendanube.com/apps/${clientId}/authorize`;
  };

  const handleCambiarSucursalStockWeb = async (sucursalId: string) => {
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    if (!empresaIdEfectivo) return;

    await supabase
      .from('integraciones_ecommerce')
      .update({ sucursal_stock_id: sucursalId || null })
      .eq('empresa_id', empresaIdEfectivo);

    setIntegracion((prev) => (prev ? { ...prev, sucursal_stock_id: sucursalId || null } : prev));
  };

  const handleSincronizarTodoTiendanube = async () => {
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    if (!empresaIdEfectivo) return;

    setSincronizandoTn(true);
    const { data, error } = await supabase.functions.invoke('tiendanube-sync', {
      body: { action: 'sync_masivo', empresa_id: empresaIdEfectivo },
    });
    setSincronizandoTn(false);

    if (error || data?.error) {
      alert('Error al sincronizar: ' + (data?.error || error?.message));
      return;
    }

    alert(
      `Sincronización completa:\n• ${data.resumen.vinculados_auto} variantes vinculadas y actualizadas automáticamente.\n• ${data.resumen.sin_coincidencia} sin coincidencia de nombre.`
    );
    cargarDatosAdmin();
  };

  const toggleAccesoRapido = async (idSeccion: string) => {
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    if (!empresaIdEfectivo) return;

    let nuevaLista: string[];
    if (accesosRapidos.includes(idSeccion)) {
      nuevaLista = accesosRapidos.filter((item) => item !== idSeccion);
    } else {
      if (accesosRapidos.length >= 3) {
        alert('Podés fijar hasta 3 accesos directos en la barra superior (además de GEMI AI y Panel Admin). Desmarcá uno para elegir otro.');
        return;
      }
      nuevaLista = [...accesosRapidos, idSeccion];
    }

    setAccesosRapidos(nuevaLista);
    setGuardandoAccesos(true);

    const rutasSeleccionadas = nuevaLista
      .map((id) => RUTA_POR_ACCESO[id])
      .filter(Boolean);

    try {
      localStorage.setItem(`gemi_accesos_directos_${empresaIdEfectivo}`, JSON.stringify(rutasSeleccionadas));
      localStorage.setItem('gemi_accesos_directos', JSON.stringify(rutasSeleccionadas));
    } catch {
      // Ignorar error de localStorage
    }

    await supabase
      .from('empresas')
      .update({ accesos_rapidos: nuevaLista })
      .eq('id', empresaIdEfectivo);

    setGuardandoAccesos(false);

    window.dispatchEvent(new Event('gemi_accesos_actualizados'));
    window.dispatchEvent(
      new CustomEvent('gemi:accesos-rapidos-actualizados', { detail: nuevaLista })
    );
  };

  const handleGuardarSeguridad = async (e: React.FormEvent) => {
    e.preventDefault();
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    if (!empresaIdEfectivo) return;

    setGuardandoSeguridad(true);
    const { error } = await supabase
      .from('empresas')
      .update({
        max_descuento_vendedor_pct: Number(maxDescuentoPct),
        pin_autorizacion_admin: pinAdmin.trim() || '1234'
      })
      .eq('id', empresaIdEfectivo);

    if (!error) {
      await registrarAuditoria({
        empresaId: empresaIdEfectivo,
        usuarioId: perfil?.id,
        usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
        accion: 'CONFIG_SEGURIDAD_ACTUALIZADA',
        detalle: `Tope de descuento vendedor ajustado a ${maxDescuentoPct}% y PIN actualizado.`
      });
      alert('Reglas de seguridad actualizadas.');
      cargarDatosAdmin();
    } else {
      alert('Error al guardar: ' + error.message);
    }
    setGuardandoSeguridad(false);
  };

  const handleCambiarEstadoUsuario = async (userId: string, nuevoEstado: boolean) => {
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    const usuarioObj = usuarios.find((u) => u.id === userId);

    const { error } = await supabase
      .from('perfiles')
      .update({ activo: nuevoEstado })
      .eq('id', userId);

    if (error) {
      alert('Error actualizando permisos: ' + error.message);
    } else {
      if (empresaIdEfectivo) {
        await registrarAuditoria({
          empresaId: empresaIdEfectivo,
          usuarioId: perfil?.id,
          usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
          accion: nuevoEstado ? 'USUARIO_HABILITADO' : 'USUARIO_SUSPENDIDO',
          detalle: `Usuario ${usuarioObj?.nombre || userId} fue ${nuevoEstado ? 'habilitado' : 'suspendido'}.`
        });
      }
      cargarDatosAdmin();
    }
  };

  const handleCambiarSucursalUsuario = async (userId: string, nuevaSucursalId: string) => {
    const { error } = await supabase
      .from('perfiles')
      .update({ sucursal_id: nuevaSucursalId || null })
      .eq('id', userId);

    if (error) {
      alert('Error cambiando sucursal: ' + error.message);
    } else {
      cargarDatosAdmin();
    }
  };

  const iniciarEdicionUsuario = (u: any) => {
    setEditandoUserId(u.id);
    setUserNombreTemp(u.nombre || '');
    setUserApellidoTemp(u.apellido || '');
    setUserRolTemp(u.rol || 'vendedor');
    setUserTelTemp(u.telefono || u.telefono_whatsapp || '');
  };

  const handleGuardarUsuarioEnFila = async (userId: string) => {
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    if (!userNombreTemp.trim()) {
      alert('El nombre no puede estar vacío.');
      return;
    }

    setGuardandoUserId(userId);
    const telLimpio = userTelTemp.replace(/[^\d+]/g, '').trim() || null;

    let query = supabase
      .from('perfiles')
      .update({
        nombre: userNombreTemp.trim(),
        apellido: userApellidoTemp.trim() || null,
        rol: userRolTemp,
        telefono: telLimpio,
        telefono_whatsapp: telLimpio
      })
      .eq('id', userId);

    if (empresaIdEfectivo) {
      query = query.eq('empresa_id', empresaIdEfectivo);
    }

    const { error } = await query;
    setGuardandoUserId(null);

    if (error) {
      alert('Error guardando datos del usuario: ' + error.message);
      return;
    }

    if (empresaIdEfectivo) {
      await registrarAuditoria({
        empresaId: empresaIdEfectivo,
        usuarioId: perfil?.id,
        usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
        accion: 'PERSONAL_EDITADO',
        detalle: `Se actualizó el perfil de ${userNombreTemp.trim()} ${userApellidoTemp.trim()} (${userRolTemp}).`
      });
    }

    setEditandoUserId(null);
    await cargarDatosAdmin();
  };

  const handleEliminarUsuario = async (u: any) => {
    if (!esAdmin) return;
    if (u.id === perfil?.id) {
      alert('No podés eliminar tu propio usuario.');
      return;
    }

    const nombreCompleto =
      `${u.nombre || ''} ${u.apellido || ''}`.trim() || u.email || 'este integrante';
    const ok = window.confirm(
      `¿Seguro que querés eliminar a "${nombreCompleto}"? Esta acción quitará su acceso al sistema.`
    );
    if (!ok) return;

    setEliminandoUserId(u.id);
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;

    await supabase.from('tareas_equipo').delete().eq('responsable_id', u.id);

    const { error } = await supabase.from('perfiles').delete().eq('id', u.id);

    if (error) {
      const { error: errBaja } = await supabase
        .from('perfiles')
        .update({
          activo: false,
          empresa_id: null,
          sucursal_id: null
        })
        .eq('id', u.id);

      setEliminandoUserId(null);
      if (errBaja) {
        alert('No se pudo eliminar el integrante: ' + errBaja.message);
        return;
      }
    } else {
      setEliminandoUserId(null);
    }

    if (empresaIdEfectivo) {
      await registrarAuditoria({
        empresaId: empresaIdEfectivo,
        usuarioId: perfil?.id,
        usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
        accion: 'PERSONAL_ELIMINADO',
        detalle: `Se eliminó a ${nombreCompleto} (${u.email || u.id}).`
      });
    }

    if (editandoUserId === u.id) {
      setEditandoUserId(null);
    }

    await cargarDatosAdmin();
  };

  const handleCrearEmpleadoPanel = async (e: React.FormEvent) => {
    e.preventDefault();
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    if (!empresaIdEfectivo || !nuevoEmpNombre.trim() || !nuevoEmpEmail.trim() || !nuevoEmpPassword.trim()) {
      alert('Completá nombre, correo electrónico y contraseña inicial.');
      return;
    }

    setCreandoEmpleado(true);
    const { data, error } = await supabase.functions.invoke('crear-empleado', {
      body: {
        empresa_id: empresaIdEfectivo,
        sucursal_id: nuevoEmpSucursalId || sucursales[0]?.id || null,
        email: nuevoEmpEmail.trim().toLowerCase(),
        password: nuevoEmpPassword,
        nombre: nuevoEmpNombre.trim(),
        apellido: nuevoEmpApellido.trim() || null,
        telefono: nuevoEmpTelefono.replace(/[^\d+]/g, '').trim() || null,
        rol: nuevoEmpRol
      }
    });
    setCreandoEmpleado(false);

    if (error || data?.error) {
      alert('No se pudo crear el integrante: ' + (data?.error || error?.message));
      return;
    }

    await registrarAuditoria({
      empresaId: empresaIdEfectivo,
      usuarioId: perfil?.id,
      usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
      accion: 'PERSONAL_CREADO',
      detalle: `Se dio de alta a ${nuevoEmpNombre.trim()} ${nuevoEmpApellido.trim()} (${nuevoEmpEmail.trim()}) con rol ${nuevoEmpRol}.`
    });

    setNuevoEmpNombre('');
    setNuevoEmpApellido('');
    setNuevoEmpEmail('');
    setNuevoEmpPassword('');
    setNuevoEmpTelefono('');
    setNuevoEmpRol('vendedor');
    await cargarDatosAdmin();
    alert('¡Integrante agregado con éxito!');
  };

  const handleGuardarMetodoPago = async () => {
    if (!esAdmin || !ventaSeleccionada || !nuevoMetodoPago) return;
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;
    const metodoAnterior = ventaSeleccionada.metodo_pago;

    const { error } = await supabase
      .from('ventas')
      .update({ metodo_pago: nuevoMetodoPago })
      .eq('id', ventaSeleccionada.id);

    if (error) {
      alert('Error al actualizar el método de pago: ' + error.message);
    } else {
      if (empresaIdEfectivo) {
        await registrarAuditoria({
          empresaId: empresaIdEfectivo,
          sucursalId: ventaSeleccionada.sucursal_id,
          usuarioId: perfil?.id,
          usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
          accion: 'METODO_PAGO_EDITADO',
          detalle: `Ticket #${ventaSeleccionada.id.slice(0, 8)} ($${Number(ventaSeleccionada.total_final).toLocaleString()}): cambió de "${metodoAnterior}" a "${nuevoMetodoPago}".`
        });
      }
      setVentaSeleccionada({ ...ventaSeleccionada, metodo_pago: nuevoMetodoPago });
      setEditandoMetodo(false);
      cargarDatosAdmin();
    }
  };

  const handleAnularVenta = async () => {
    if (!esAdmin || !ventaSeleccionada || ventaSeleccionada.estado === 'anulada') return;
    const confirmar = window.confirm(
      `¿Confirmás ANULAR este ticket por $${Number(ventaSeleccionada.total_final).toLocaleString()}? Se devolverá el stock automáticamente a ${ventaSeleccionada.sucursales?.nombre}.`
    );
    if (!confirmar) return;

    setAnulandoVenta(true);
    const empresaIdEfectivo = empresa?.id || perfil?.empresa_id;

    try {
      for (const det of ventaSeleccionada.ventas_detalle || []) {
        if (det.variante_id) {
          const { data: stockAct } = await supabase
            .from('stock_sucursal')
            .select('cantidad')
            .eq('variante_id', det.variante_id)
            .eq('sucursal_id', ventaSeleccionada.sucursal_id)
            .maybeSingle();

          const nuevaCant = Number(stockAct?.cantidad || 0) + Number(det.cantidad || 0);

          await supabase
            .from('stock_sucursal')
            .upsert(
              {
                variante_id: det.variante_id,
                sucursal_id: ventaSeleccionada.sucursal_id,
                cantidad: nuevaCant,
                updated_at: new Date().toISOString()
              },
              { onConflict: 'variante_id,sucursal_id' }
            );
        }
      }

      const { error } = await supabase
        .from('ventas')
        .update({ estado: 'anulada' })
        .eq('id', ventaSeleccionada.id);

      if (error) throw error;

      if (empresaIdEfectivo) {
        await registrarAuditoria({
          empresaId: empresaIdEfectivo,
          sucursalId: ventaSeleccionada.sucursal_id,
          usuarioId: perfil?.id,
          usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
          accion: 'VENTA_ANULADA',
          detalle: `Ticket #${ventaSeleccionada.id.slice(0, 8)} por $${Number(ventaSeleccionada.total_final).toLocaleString()} fue ANULADO y su stock reingresado en ${ventaSeleccionada.sucursales?.nombre}.`
        });
      }

      setVentaSeleccionada(null);
      cargarDatosAdmin();
    } catch (err: any) {
      alert('Error al anular venta: ' + err.message);
    } finally {
      setAnulandoVenta(false);
    }
  };

  const opcionesAccesosRapidos = [
    { id: 'ventas', label: 'Tus Ventas', icon: ShoppingCart, visible: true },
    { id: 'caja', label: 'Tu Caja', icon: DollarSign, visible: true },
    { id: 'reservas', label: 'Reservas', icon: BookmarkCheck, visible: empresa?.modulo_senas !== false },
    { id: 'cambios', label: 'Cambios', icon: RotateCcw, visible: empresa?.modulo_cambios !== false },
    { id: 'catalogo', label: 'Tus Prendas', icon: Boxes, visible: true },
    { id: 'traspasos', label: 'Mover Stock', icon: ArrowLeftRight, visible: Boolean(empresa?.modulo_traspasos) },
    { id: 'tareas', label: 'Tareas', icon: CheckSquare, visible: Boolean((empresa as any)?.modulo_tareas) },
    { id: 'calendario', label: 'Agenda', icon: Calendar, visible: (empresa as any)?.modulo_calendario !== false }
  ].filter((op) => op.visible);

  const ventasValidas = ventas.filter((v) => v.estado === 'completada');
  const totalFacturado = ventasValidas.reduce((acc, v) => acc + Number(v.total_final), 0);
  const totalTickets = ventasValidas.length;
  const ticketPromedio = totalTickets > 0 ? totalFacturado / totalTickets : 0;

  const costoTotalHistorico = detallesVenta.reduce((acc, d) => acc + (Number(d.costo_unitario_historico) * d.cantidad), 0);
  const facturadoDetalles = detallesVenta.reduce((acc, d) => acc + Number(d.subtotal_linea), 0);
  const gananciaBruta = Math.max(0, facturadoDetalles - costoTotalHistorico);
  const margenPromedio = facturadoDetalles > 0 ? (gananciaBruta / facturadoDetalles) * 100 : 0;

  const heatmapMatriz: { [key: string]: number } = {};
  ventasValidas.forEach((v) => {
    const d = new Date(v.created_at);
    const diaIndex = (d.getDay() + 6) % 7;
    const hora = d.getHours();
    if (hora >= 9 && hora <= 22) {
      const clave = `${diaIndex}-${hora}`;
      heatmapMatriz[clave] = (heatmapMatriz[clave] || 0) + 1;
    }
  });

  const getHeatmapColor = (conteo: number) => {
    if (!conteo || conteo === 0) return 'bg-slate-950 text-slate-600 border border-slate-900';
    if (conteo === 1) return 'bg-emerald-950 text-emerald-400 border border-emerald-800/40';
    if (conteo <= 3) return 'bg-emerald-700 text-white font-bold';
    if (conteo <= 6) return 'bg-amber-600 text-white font-bold';
    return 'bg-rose-600 text-white font-black animate-pulse';
  };

  const calcularMetricasMensuales = (anio: number): { [mes: number]: MetricaMes } => {
    const resultado: { [mes: number]: MetricaMes } = {};
    for (let m = 0; m < 12; m++) {
      resultado[m] = { anio, mes: m, totalVentas: 0, totalPrendas: 0 };
    }

    ventasValidas.forEach((v) => {
      const d = new Date(v.created_at);
      if (d.getFullYear() === anio) {
        const m = d.getMonth();
        resultado[m].totalVentas += Number(v.total_final);
      }
    });

    detallesVenta.forEach((d) => {
      const fecha = new Date(d.ventas?.created_at || d.created_at);
      if (fecha.getFullYear() === anio) {
        const m = fecha.getMonth();
        if (resultado[m]) {
          resultado[m].totalPrendas += Number(d.cantidad);
        }
      }
    });

    return resultado;
  };

  const metricasAnioActual = calcularMetricasMensuales(anioSeleccionado);
  const metricasAnioAnterior = calcularMetricasMensuales(anioSeleccionado - 1);

  const getFechaLocalYYYYMMDD = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const ponerFechaHoy = () => {
    setFiltroFechaHistorial(getFechaLocalYYYYMMDD(new Date()));
    setMesFiltroActivo(null);
  };

  const ventasFiltradasHistorial = ventas.filter((v) => {
    const d = new Date(v.created_at);

    if (filtroFechaHistorial) {
      const fechaLocalVenta = getFechaLocalYYYYMMDD(d);
      if (fechaLocalVenta !== filtroFechaHistorial) return false;
    }

    if (mesFiltroActivo !== null) {
      if (d.getFullYear() !== anioSeleccionado || d.getMonth() !== mesFiltroActivo) {
        return false;
      }
    }

    if (busquedaTextoHistorial.trim()) {
      const q = busquedaTextoHistorial.toLowerCase().trim();
      const atendio = `${v.perfiles?.nombre || ''} ${v.perfiles?.apellido || ''}`.toLowerCase();
      const cliente = (v.clientes?.nombre || '').toLowerCase();
      const fechaStr = d.toLocaleDateString();
      const metodo = (v.metodo_pago || '').toLowerCase();
      const coincide = atendio.includes(q) || cliente.includes(q) || fechaStr.includes(q) || metodo.includes(q);
      if (!coincide) return false;
    }

    return true;
  });

  // Filas planas para "Tus Prendas por Sucursal" con soporte de colapsado / Leer más...
  const filasPrendasSucursal = productosConStock.flatMap((prod) =>
    (prod.variantes || [])
      .filter((v: any) => {
        if (!busquedaMatrizStock.trim()) return true;
        const termino = busquedaMatrizStock.toLowerCase().trim();
        const coincideNombre = prod.nombre?.toLowerCase().includes(termino);
        const coincideColor = v.color?.toLowerCase().includes(termino);
        const coincideTalle = v.talles_catalogo?.etiqueta?.toLowerCase().includes(termino);
        return coincideNombre || coincideColor || coincideTalle;
      })
      .map((v: any) => ({ prod, v }))
  );

  const hayBusquedaPrendas = Boolean(busquedaMatrizStock.trim());
  const superaLimitePrendas = !hayBusquedaPrendas && filasPrendasSucursal.length > LIMITE_FILAS_PRENDAS_SUCURSAL;
  const filasPrendasVisibles =
    hayBusquedaPrendas || verTodasPrendasSucursal
      ? filasPrendasSucursal
      : filasPrendasSucursal.slice(0, LIMITE_FILAS_PRENDAS_SUCURSAL);
  const filasOcultasPrendas = Math.max(0, filasPrendasSucursal.length - LIMITE_FILAS_PRENDAS_SUCURSAL);

  const contextoTicketAudit = ventaSeleccionada
    ? obtenerContextoAuditoriaTicket(ventaSeleccionada)
    : null;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-wide text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-sky-400" />
            {esAdmin ? 'RESUMEN DEL NEGOCIO' : 'Panel de Encargado'}
          </h1>
          <p className="text-sm text-slate-400">
            {esAdmin
              ? 'Control consolidado de facturación, rentabilidad, concesiones y asignación de personal.'
              : 'Auditoría operativa de caja, ventas, traspasos, histórico, mapa de calor y stock.'}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
          <span className="text-slate-400 font-semibold uppercase">Sucursal:</span>
          <select
            value={filtroSucursal}
            onChange={(e) => setFiltroSucursal(e.target.value)}
            className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
          >
            {esAdmin && <option value="todas" className="bg-slate-900">Todas (Marca Consolidada)</option>}
            {sucursales
              .filter((s) => esAdmin || !perfil?.sucursal_id || s.id === perfil.sucursal_id)
              .map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900">{s.nombre}</option>
              ))}
          </select>
        </div>
      </div>

      {esAdmin && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Recaudación Total</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-black text-white">${totalFacturado.toLocaleString()}</p>
              <p className="text-[11px] text-emerald-400 flex items-center gap-0.5">
                <ArrowUpRight className="w-3.5 h-3.5" /> En tiempo real
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Ticket Promedio</span>
                <ShoppingBag className="w-4 h-4 text-sky-400" />
              </div>
              <p className="text-2xl font-black text-white">${Math.round(ticketPromedio).toLocaleString()}</p>
              <p className="text-[11px] text-slate-400">Sobre {totalTickets} operaciones registradas</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Margen Bruto Estimado</span>
                <TrendingUp className="w-4 h-4 text-sky-400" />
              </div>
              <p className="text-2xl font-black text-sky-400">+{margenPromedio.toFixed(1)}%</p>
              <p className="text-[11px] text-slate-400">${gananciaBruta.toLocaleString()} utilidad real</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Pendiente Concesión</span>
                <Truck className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-2xl font-black text-amber-400">
                ${Math.round(totalConcesionPendienteGlobal).toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-400">A liquidar a concesionantes</p>
            </div>
          </div>

          {/* INFORMACION DE PROVEEDORES */}
          <div id="proveedores-concesiones" className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
                  <Truck className="w-5 h-5 text-amber-400" />
                  INFORMACION DE PROVEEDORES
                </h2>
                <p className="text-xs text-slate-400">
                  Cargá proveedores y definí el <strong>porcentaje (%) o monto fijo ($)</strong> directamente en cada prenda desde <strong>Tus Prendas</strong>.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleCrearProveedor}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-950 border border-slate-800 p-4 rounded-xl text-xs items-end"
            >
              <div className="lg:col-span-2">
                <label className="block uppercase font-bold text-slate-400 mb-1">Nombre / Marca Proveedor *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Marca / Proveedor Concesión"
                  value={provNombre}
                  onChange={(e) => setProvNombre(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block uppercase font-bold text-slate-400 mb-1">WhatsApp</label>
                <input
                  type="text"
                  placeholder="Ej. 2615551234"
                  value={provWhatsapp}
                  onChange={(e) => setProvWhatsapp(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block uppercase font-bold text-slate-400 mb-1">Alias / CBU</label>
                <input
                  type="text"
                  placeholder="Opcional"
                  value={provAlias}
                  onChange={(e) => setProvAlias(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={provEsConcesion}
                    onChange={(e) => setProvEsConcesion(e.target.checked)}
                  />
                  A concesión
                </label>

                <button
                  type="submit"
                  disabled={guardandoProv}
                  className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-black py-2 px-3 rounded-lg uppercase tracking-wider cursor-pointer inline-flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {guardandoProv ? 'Guardando...' : 'Agregar'}
                </button>
              </div>
            </form>

            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase font-bold">
                  <tr>
                    <th className="px-4 py-3">Proveedor</th>
                    <th className="px-3 py-3">Modalidad</th>
                    <th className="px-3 py-3">WhatsApp / Alias</th>
                    <th className="px-3 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {proveedores.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-5 text-slate-500">
                        Todavía no cargaste proveedores. Agregá uno arriba para asignar concesiones en cada prenda.
                      </td>
                    </tr>
                  ) : (
                    proveedores.map((p) => {
                      const editandoEstaFila = filaEditandoId === p.id;
                      return (
                        <tr key={p.id} className={editandoEstaFila ? 'bg-sky-500/5' : 'hover:bg-slate-800/30'}>
                          <td className="px-4 py-2.5 font-bold text-white">
                            {editandoEstaFila ? (
                              <input
                                type="text"
                                value={filaNombre}
                                onChange={(e) => setFilaNombre(e.target.value)}
                                className="w-full bg-slate-950 border border-sky-500 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                                autoFocus
                              />
                            ) : (
                              p.nombre
                            )}
                          </td>

                          <td className="px-3 py-2.5">
                            {editandoEstaFila ? (
                              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={filaEsConcesion}
                                  onChange={(e) => setFilaEsConcesion(e.target.checked)}
                                />
                                Concesión
                              </label>
                            ) : p.es_concesion ? (
                              <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold text-[10px] uppercase">
                                Concesión (por prenda)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold text-[10px] uppercase">
                                Proveedor General
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-2.5 text-slate-400">
                            {editandoEstaFila ? (
                              <div className="flex flex-wrap gap-1.5">
                                <input
                                  type="text"
                                  placeholder="WhatsApp"
                                  value={filaWhatsapp}
                                  onChange={(e) => setFilaWhatsapp(e.target.value)}
                                  className="w-28 bg-slate-950 border border-slate-700 focus:border-sky-500 rounded-lg px-2 py-1 text-xs text-white font-mono focus:outline-none"
                                />
                                <input
                                  type="text"
                                  placeholder="Alias / CBU"
                                  value={filaAlias}
                                  onChange={(e) => setFilaAlias(e.target.value)}
                                  className="w-28 bg-slate-950 border border-slate-700 focus:border-sky-500 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                                />
                              </div>
                            ) : (
                              <>
                                {p.telefono_whatsapp || 'Sin tel.'}
                                {p.alias_cbu ? ` · ${p.alias_cbu}` : ''}
                              </>
                            )}
                          </td>

                          <td className="px-3 py-2.5 text-right">
                            {editandoEstaFila ? (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  disabled={guardandoFilaId === p.id}
                                  onClick={() => handleGuardarEdicionEnFila(p.id)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                  title="Guardar cambios en este renglón"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  {guardandoFilaId === p.id ? '...' : 'Guardar'}
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelarEdicionEnFila}
                                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-bold inline-flex items-center cursor-pointer"
                                  title="Cancelar edición"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => iniciarEdicionEnFila(p)}
                                  className="p-1.5 bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-slate-300 rounded-lg cursor-pointer"
                                  title="Editar en este renglón"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEliminarProveedor(p)}
                                  className="p-1.5 bg-slate-800 hover:bg-rose-600 text-rose-400 hover:text-white rounded-lg cursor-pointer"
                                  title="Eliminar proveedor"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {resumenConcesiones.length > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-400">
                  Liquidación Separada de Concesiones
                </h3>
                <div className="overflow-x-auto border border-slate-800 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-slate-400 uppercase font-bold">
                      <tr>
                        <th className="px-4 py-2.5">Concesionante</th>
                        <th className="px-3 py-2.5 text-center">Unid. Vendidas</th>
                        <th className="px-3 py-2.5 text-right">Total Vendido</th>
                        <th className="px-3 py-2.5 text-right">Pendiente a Liquidar</th>
                        <th className="px-3 py-2.5 text-right">Liquidar / Avisar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {resumenConcesiones.map((item) => {
                        const waLink = construirLinkWhatsappConcesion(item);
                        return (
                          <tr key={item.proveedor.id} className="hover:bg-slate-800/30">
                            <td className="px-4 py-2.5 font-bold text-white">
                              {item.proveedor.nombre}
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono text-slate-200">
                              {item.unidadesVendidas}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                              ${Math.round(item.brutoVendido).toLocaleString()}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-black text-amber-400">
                              ${Math.round(item.saldoPendiente).toLocaleString()}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {waLink && (
                                  <a
                                    href={waLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 font-bold inline-flex items-center gap-1"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                                  </a>
                                )}
                                <button
                                  type="button"
                                  disabled={item.saldoPendiente <= 0}
                                  onClick={() => handleLiquidarProveedor(item)}
                                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Marcar Liquidado
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* ACCESOS DIRECTOS A LA BARRA SUPERIOR */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
                  <Pin className="w-5 h-5 text-sky-400" />
                  ACCESOS DIRECTOS A LA BARRA SUPERIOR
                </h2>
                <p className="text-xs text-slate-400">
                  Elegí hasta <strong>3 secciones</strong> para tenerlas siempre a mano arriba (además de <strong>GEMI AI</strong> y <strong>Panel Admin</strong> que quedan fijos).
                </p>
              </div>

              <span className="text-xs font-black px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 self-start sm:self-auto">
                {guardandoAccesos ? 'Guardando...' : `${accesosRapidos.length} / 3 fijados`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {opcionesAccesosRapidos.map((op) => {
                const Icono = op.icon;
                const seleccionado = accesosRapidos.includes(op.id);
                const bloqueadoPorLimite = !seleccionado && accesosRapidos.length >= 3;

                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => toggleAccesoRapido(op.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                      seleccionado
                        ? 'bg-sky-500/15 border-sky-400 text-white shadow-sm'
                        : bloqueadoPorLimite
                        ? 'bg-slate-950/60 border-slate-800/70 text-slate-500 opacity-60 hover:opacity-80'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icono className={`w-4 h-4 ${seleccionado ? 'text-sky-400' : 'text-slate-400'}`} />
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-black ${
                          seleccionado
                            ? 'bg-sky-400 text-slate-950'
                            : 'border border-slate-700 text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                    </div>
                    <span className="text-xs font-bold leading-tight">{op.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* INTEGRACION TIENDANUBE/API */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
                  <Globe className="w-5 h-5 text-sky-400" />
                  INTEGRACION TIENDANUBE/API
                </h2>
                <p className="text-xs text-slate-400">
                  Emparejá todo tu catálogo en 1 clic sin cargar SKU a mano y descontá stock automático ante cada venta web.
                </p>
              </div>
            </div>

            {!empresa?.modulo_tiendanube && !empresa?.modulo_api_web ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    Disponible desde Plan GEMI Turbo IA
                  </span>
                  <p className="text-sm font-bold text-white pt-1">
                    Conectá tu Tiendanube o Página Web Propia con GEMI
                  </p>
                  <p className="text-xs text-slate-400">
                    Sincronizá precios, talles y stock al instante en todos tus canales sin planillas ni carga manual de SKUs.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {empresa?.modulo_tiendanube && (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-sky-400">
                          Plan Turbo IA & Élite
                        </span>
                        <h3 className="text-sm font-black text-white">Tiendanube Sync Automático</h3>
                      </div>
                      {integracion?.tiendanube_conectado ? (
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          ● Conectada ({integracion.tiendanube_store_name})
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-400">
                          Sin vincular
                        </span>
                      )}
                    </div>

                    {!integracion?.tiendanube_conectado ? (
                      <button
                        type="button"
                        onClick={handleConectarTiendanube}
                        className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-black py-2.5 px-4 rounded-lg text-xs uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        Conectar Tiendanube en 1 Clic
                      </button>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                            Sucursal que abastece la Tienda Online
                          </label>
                          <select
                            value={integracion?.sucursal_stock_id || ''}
                            onChange={(e) => handleCambiarSucursalStockWeb(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-semibold"
                          >
                            <option value="">-- Seleccioná una sucursal --</option>
                            {sucursales.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.nombre}
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          type="button"
                          disabled={sincronizandoTn}
                          onClick={handleSincronizarTodoTiendanube}
                          className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 text-slate-950 font-black py-2.5 px-4 rounded-lg text-xs uppercase tracking-wider cursor-pointer transition-colors flex items-center justify-center gap-2"
                        >
                          <RefreshCw className={`w-4 h-4 ${sincronizandoTn ? 'animate-spin' : ''}`} />
                          {sincronizandoTn ? 'Auto-emparejando catálogo...' : 'Auto-Vincular y Sincronizar Todo Ahora'}
                        </button>

                        {integracion?.resumen_ultima_sync && (
                          <div className="text-[11px] text-slate-400 bg-slate-900/80 border border-slate-800 rounded-lg p-3 space-y-1">
                            <p className="text-emerald-400 font-bold">
                              ✓ {integracion.resumen_ultima_sync.vinculados_auto} variantes sincronizadas automáticamente
                            </p>
                            {(integracion.resumen_ultima_sync.sin_coincidencia || 0) > 0 && (
                              <p className="text-amber-400">
                                ⚠ {integracion.resumen_ultima_sync.sin_coincidencia} productos en Tiendanube con nombre distinto a GEMI
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                        Exclusivo Plan Élite
                      </span>
                      <h3 className="text-sm font-black text-white">API Abierta para Webs Propias (WooCommerce / Custom)</h3>
                    </div>
                  </div>

                  {!empresa?.modulo_api_web ? (
                    <p className="text-xs text-slate-400 leading-relaxed">
                      ¿Tenés una página web propia fuera de Tiendanube? Pasate al <strong>Plan GEMI Élite</strong> para obtener tu API Key y conectar cualquier tienda online o desarrollo a medida.
                    </p>
                  ) : (
                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                          Tu API Key Privada (Header: x-api-key)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            readOnly
                            value={integracion?.api_key_publica || ''}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 font-mono text-xs text-sky-400"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(integracion?.api_key_publica || '');
                              setCopiadoApiKey(true);
                              setTimeout(() => setCopiadoApiKey(false), 2000);
                            }}
                            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-bold cursor-pointer shrink-0"
                          >
                            {copiadoApiKey ? 'Copiada ✓' : 'Copiar'}
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        <strong>Endpoint Stock & Ventas:</strong>{' '}
                        <code className="text-slate-300">{`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tiendanube-sync`}</code>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* HISTORIAL DE APERTURA/CIERRE DE CAJA */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
            <WalletCards className="w-5 h-5 text-emerald-400" />
            HISTORIAL DE APERTURA/CIERRE DE CAJA
          </h2>
          <p className="text-xs text-slate-400">
            Registro histórico de aperturas, cierres, responsables de turno y arqueo ciego.
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-3 py-3">Sucursal</th>
                <th className="px-3 py-3">Apertura</th>
                <th className="px-3 py-3">Abierta Por</th>
                <th className="px-3 py-3 text-right">Fondo Inicial</th>
                <th className="px-3 py-3">Cierre</th>
                <th className="px-3 py-3">Cerrada Por</th>
                <th className="px-3 py-3 text-right">Declarado</th>
                <th className="px-3 py-3 text-right">Diferencia</th>
                <th className="px-3 py-3 text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {turnosCaja.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-6 text-slate-500">
                    No hay turnos de caja registrados.
                  </td>
                </tr>
              ) : (
                turnosCaja.map((t) => {
                  const dif = Number(t.diferencia || 0);
                  const abrio = t.usuario_apertura ? `${t.usuario_apertura.nombre} ${t.usuario_apertura.apellido || ''}` : 'Operador';
                  const cerro = t.usuario_cierre ? `${t.usuario_cierre.nombre} ${t.usuario_cierre.apellido || ''}` : (t.estado === 'cerrada' ? abrio : '-');

                  return (
                    <tr key={t.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {new Date(t.fecha_apertura).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-200">
                        {t.sucursales?.nombre}
                      </td>
                      <td className="px-3 py-3 font-mono text-slate-400">
                        {new Date(t.fecha_apertura).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} hs
                      </td>
                      <td className="px-3 py-3 font-semibold text-sky-400">
                        {abrio}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-slate-200">
                        ${Number(t.monto_inicial_efectivo).toLocaleString()}
                      </td>
                      <td className="px-3 py-3 font-mono text-slate-400">
                        {t.fecha_cierre
                          ? `${new Date(t.fecha_cierre).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} hs`
                          : '-'}
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-300">
                        {cerro}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-slate-200">
                        {t.monto_cierre_declarado !== null && t.monto_cierre_declarado !== undefined
                          ? `$${Number(t.monto_cierre_declarado).toLocaleString()}`
                          : '-'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold">
                        {t.estado === 'cerrada' ? (
                          <span className={dif < 0 ? 'text-rose-400' : dif > 0 ? 'text-sky-400' : 'text-emerald-400'}>
                            {dif === 0 ? '$0' : `${dif > 0 ? '+' : ''}$${dif.toLocaleString()}`}
                          </span>
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          t.estado === 'abierta'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 animate-pulse'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}>
                          {t.estado}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* TODAS TUS VENTAS */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
              <Receipt className="w-5 h-5 text-sky-400" />
              TODAS TUS VENTAS
            </h2>
            <p className="text-xs text-slate-400">
              {mesFiltroActivo !== null
                ? `Mostrando ventas de ${MESES[mesFiltroActivo]} ${anioSeleccionado}`
                : filtroFechaHistorial
                  ? `Filtrando tickets del ${filtroFechaHistorial.split('-').reverse().join('/')}`
                  : 'Registro cronológico con vendedor responsable, método de pago y prendas vendidas.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {mesFiltroActivo !== null && (
              <button
                onClick={() => setMesFiltroActivo(null)}
                className="text-xs text-amber-400 hover:text-amber-300 font-bold bg-amber-500/10 border border-amber-500/30 px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Quitar {MESES[mesFiltroActivo]}
              </button>
            )}

            <button
              onClick={ponerFechaHoy}
              className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 ${
                filtroFechaHistorial === getFechaLocalYYYYMMDD(new Date())
                  ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-sm'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white hover:border-slate-700'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Hoy
            </button>

            <div className="relative">
              <input
                type="date"
                value={filtroFechaHistorial}
                onChange={(e) => {
                  setFiltroFechaHistorial(e.target.value);
                  setMesFiltroActivo(null);
                }}
                className="bg-slate-950 border border-slate-800 text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-sky-500 cursor-pointer font-sans [color-scheme:dark]"
              />
            </div>

            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar ticket, cliente o vendedor..."
                value={busquedaTextoHistorial}
                onChange={(e) => setBusquedaTextoHistorial(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 w-full sm:w-60"
              />
            </div>

            {(filtroFechaHistorial || busquedaTextoHistorial) && (
              <button
                onClick={() => {
                  setFiltroFechaHistorial('');
                  setBusquedaTextoHistorial('');
                }}
                className="text-xs text-slate-400 hover:text-rose-400 px-2 py-1 cursor-pointer font-semibold"
                title="Limpiar filtros"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Fecha & Hora</th>
                <th className="px-3 py-3">Sucursal</th>
                <th className="px-3 py-3">Atendido Por</th>
                <th className="px-3 py-3">Cliente</th>
                <th className="px-3 py-3">Método de Pago</th>
                <th className="px-3 py-3 text-right">Total Cobrado</th>
                <th className="px-3 py-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {ventasFiltradasHistorial.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-6 text-slate-500">
                    No hay operaciones registradas con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                ventasFiltradasHistorial.map((v) => {
                  const estaAnulada = v.estado === 'anulada';
                  return (
                    <tr key={v.id} className={`hover:bg-slate-800/30 ${estaAnulada ? 'opacity-60 bg-rose-950/10' : ''}`}>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {new Date(v.created_at).toLocaleDateString()}{' '}
                        {new Date(v.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} hs
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-300">
                        {v.sucursales?.nombre}
                      </td>
                      <td className="px-3 py-3 font-semibold text-sky-400">
                        {v.perfiles ? `${v.perfiles.nombre} ${v.perfiles.apellido || ''}` : 'Vendedor Mostrador'}
                      </td>
                      <td className="px-3 py-3 text-slate-300">
                        {v.clientes?.nombre || 'Consumidor Final'}
                      </td>
                      <td className="px-3 py-3 capitalize font-bold text-slate-300">
                        <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
                          {v.metodo_pago === 'transferencia' ? 'Mercado Pago / Transf.' : v.metodo_pago}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-black font-mono text-sm">
                        {estaAnulada ? (
                          <span className="text-rose-400 line-through">
                            ${Number(v.total_final).toLocaleString()} (ANULADA)
                          </span>
                        ) : (
                          <span className="text-emerald-400">
                            ${Number(v.total_final).toLocaleString()}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          onClick={() => {
                            setVentaSeleccionada(v);
                            setNuevoMetodoPago(v.metodo_pago);
                            setEditandoMetodo(false);
                          }}
                          className="bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-slate-300 px-2.5 py-1.5 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> {esAdmin ? 'Ver / Editar' : 'Ver'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* HISTORIAL DE MOVIMIENTOS ENTRE LOCALES */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
              <ArrowLeftRight className="w-5 h-5 text-sky-400" />
              HISTORIAL DE MOVIMIENTOS ENTRE LOCALES
            </h2>
            <p className="text-xs text-slate-400">
              Auditoría global de envíos entre locales con operadores emisores y receptores identificados.
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {todosLosTraspasos.length} remitos registrados
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Fecha & Hora</th>
                <th className="px-3 py-3">Origen</th>
                <th className="px-3 py-3">Destino</th>
                <th className="px-3 py-3">Despachado Por</th>
                <th className="px-3 py-3">Aceptado / Recibido Por</th>
                <th className="px-3 py-3">Prenda & Detalle</th>
                <th className="px-3 py-3 text-center">Cantidad</th>
                <th className="px-3 py-3 text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {todosLosTraspasos.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-6 text-slate-500">
                    No se registran movimientos logísticos entre locales.
                  </td>
                </tr>
              ) : (
                todosLosTraspasos.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3 font-mono text-slate-300">
                      {new Date(t.created_at).toLocaleDateString()}{' '}
                      {new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} hs
                    </td>
                    <td className="px-3 py-3 font-bold text-white">
                      {t.sucursal_origen?.nombre}
                    </td>
                    <td className="px-3 py-3 font-bold text-sky-400">
                      {t.sucursal_destino?.nombre}
                    </td>
                    <td className="px-3 py-3 text-slate-300 font-semibold">
                      {t.usuario_emisor ? `${t.usuario_emisor.nombre} ${t.usuario_emisor.apellido || ''}` : 'Operador'}
                    </td>
                    <td className="px-3 py-3">
                      {t.usuario_receptor ? (
                        <span className="text-emerald-400 font-semibold">
                          {t.usuario_receptor.nombre} {t.usuario_receptor.apellido || ''}
                        </span>
                      ) : (
                        <span className="text-amber-400 font-semibold italic">Pendiente de recepción</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-300">
                      {t.traspasos_detalle?.map((d: any, idx: number) => (
                        <span key={idx}>
                          {d.variantes?.productos?.nombre} ({d.variantes?.color} · Talle {d.variantes?.talles_catalogo?.etiqueta})
                        </span>
                      ))}
                    </td>
                    <td className="px-3 py-3 text-center font-black text-slate-100 font-mono">
                      {t.traspasos_detalle?.reduce((acc: number, d: any) => acc + d.cantidad_enviada, 0)} unid.
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          t.estado === 'recibido'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {t.estado === 'recibido' ? 'Recibido' : 'En Tránsito'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* VENTAS POR MES/AÑO */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
              <CalendarDays className="w-5 h-5 text-sky-400" />
              VENTAS POR MES/AÑO
            </h2>
            <p className="text-xs text-slate-400">
              Hacé clic sobre cualquier mes para filtrar el historial de tickets de ese período.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 font-semibold uppercase">Año:</span>
            <select
              value={anioSeleccionado}
              onChange={(e) => {
                setAnioSeleccionado(parseInt(e.target.value));
                setMesFiltroActivo(null);
              }}
              className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
            >
              {[anioActual, anioActual - 1, anioActual - 2].map((a) => (
                <option key={a} value={a} className="bg-slate-900">{a}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Mes</th>
                <th className="px-4 py-3 text-right">Recaudación {anioSeleccionado - 1}</th>
                <th className="px-4 py-3 text-right">Recaudación {anioSeleccionado}</th>
                <th className="px-4 py-3 text-center">Prendas ({anioSeleccionado})</th>
                <th className="px-4 py-3 text-right">Crecimiento Interanual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {MESES.map((nombreMes, idx) => {
                const actual = metricasAnioActual[idx]?.totalVentas || 0;
                const anterior = metricasAnioAnterior[idx]?.totalVentas || 0;
                const prendas = metricasAnioActual[idx]?.totalPrendas || 0;

                let crecimiento: number | null = null;
                if (anterior > 0) {
                  crecimiento = ((actual - anterior) / anterior) * 100;
                }

                const esMesSeleccionado = mesFiltroActivo === idx;

                return (
                  <tr
                    key={nombreMes}
                    onClick={() => {
                      setMesFiltroActivo(idx);
                      setFiltroFechaHistorial('');
                    }}
                    className={`cursor-pointer transition-colors ${
                      esMesSeleccionado ? 'bg-sky-500/10 border-l-4 border-sky-400' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-4 py-3 font-bold text-white flex items-center gap-2">
                      {nombreMes}
                      {actual > 0 && (
                        <span className="text-[10px] bg-slate-800 text-sky-400 px-1.5 py-0.5 rounded font-mono">
                          Ver tickets
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-400 font-mono">
                      ${anterior.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-black text-slate-100 font-mono">
                      ${actual.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-sky-400">
                      {prendas > 0 ? `${prendas} unid.` : '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-bold">
                      {anterior === 0 && actual === 0 ? (
                        <span className="text-slate-600">-</span>
                      ) : anterior === 0 && actual > 0 ? (
                        <span className="text-emerald-400 font-semibold">+100% (Nuevo)</span>
                      ) : crecimiento !== null ? (
                        <span
                          className={`flex items-center justify-end gap-1 ${
                            crecimiento >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          <Percent className="w-3 h-3" />
                          {crecimiento >= 0 ? '+' : ''}{crecimiento.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MAPA DE CALOR DE VENTAS */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex justify-between items-center">
          <div className="space-y-0.5">
            <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
              <Clock className="w-5 h-5 text-sky-400" /> MAPA DE CALOR DE VENTAS (09:00 a 22:00 hs)
            </h2>
            <p className="text-xs text-slate-400">
              Identifica los horarios y días de mayor afluencia en mostrador para organizar turnos del personal.
            </p>
          </div>

          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold">
            <span>Baja</span>
            <div className="flex gap-1">
              <span className="w-3 h-3 bg-slate-950 border border-slate-800 rounded-xs"></span>
              <span className="w-3 h-3 bg-emerald-950 rounded-xs"></span>
              <span className="w-3 h-3 bg-emerald-700 rounded-xs"></span>
              <span className="w-3 h-3 bg-amber-600 rounded-xs"></span>
              <span className="w-3 h-3 bg-rose-600 rounded-xs"></span>
            </div>
            <span>Alta Afluencia</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr>
                <th className="p-2 text-left text-slate-500 font-semibold">Día / Hora</th>
                {HORAS_JORNADA.map((h) => (
                  <th key={h} className="p-2 text-slate-400 font-medium">
                    {h}h
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DIAS_SEMANA.map((dia, dIdx) => (
                <tr key={dia}>
                  <td className="p-2 text-left font-bold text-slate-300">{dia}</td>
                  {HORAS_JORNADA.map((h) => {
                    const cant = heatmapMatriz[`${dIdx}-${h}`] || 0;
                    return (
                      <td key={h} className="p-1">
                        <div
                          title={`${cant} ventas registradas el ${dia} a las ${h}:00 hs`}
                          className={`w-full py-2 rounded text-[11px] transition-all cursor-default ${getHeatmapColor(cant)}`}
                        >
                          {cant > 0 ? cant : ''}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* TUS PRENDAS POR SUCURSAL */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
              <Layers className="w-5 h-5 text-sky-400" /> TUS PRENDAS POR SUCURSAL
            </h2>
            <p className="text-xs text-slate-400">
              Visualización simultánea de existencias cruzando talles y colores en cada local ({filasPrendasSucursal.length} combinaciones).
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              placeholder="Buscar prenda, color o talle..."
              value={busquedaMatrizStock}
              onChange={(e) => setBusquedaMatrizStock(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
            />
            {busquedaMatrizStock && (
              <button
                onClick={() => setBusquedaMatrizStock('')}
                className="absolute right-2.5 top-2 text-slate-500 hover:text-white text-xs cursor-pointer"
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Prenda</th>
                <th className="px-3 py-3">Color</th>
                <th className="px-3 py-3">Talle</th>
                {sucursales.map((s) => (
                  <th key={s.id} className="px-3 py-3 text-center">{s.nombre}</th>
                ))}
                <th className="px-3 py-3 text-right">Total Marca</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filasPrendasVisibles.length === 0 ? (
                <tr>
                  <td colSpan={4 + sucursales.length} className="text-center py-6 text-slate-500">
                    No se encontraron prendas con ese criterio.
                  </td>
                </tr>
              ) : (
                filasPrendasVisibles.map(({ prod, v }) => {
                  let totalPrendaMarca = 0;

                  return (
                    <tr key={v.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-2.5 font-bold text-white">{prod.nombre}</td>
                      <td className="px-3 py-2.5 text-slate-300">{v.color}</td>
                      <td className="px-3 py-2.5 text-sky-400 font-bold">
                        {v.talles_catalogo?.tipo_curva === 'unico' ? 'Único' : `Talle ${v.talles_catalogo?.etiqueta}`}
                      </td>

                      {sucursales.map((s) => {
                        const stockLocal = v.stock_sucursal?.find((st: any) => st.sucursal_id === s.id)?.cantidad || 0;
                        totalPrendaMarca += stockLocal;

                        return (
                          <td key={s.id} className="px-3 py-2.5 text-center font-semibold">
                            <span className={stockLocal > 0 ? 'text-slate-200' : 'text-slate-600'}>
                              {stockLocal}
                            </span>
                          </td>
                        );
                      })}

                      <td className="px-3 py-2.5 text-right font-black text-emerald-400">
                        {totalPrendaMarca} unid.
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {superaLimitePrendas && (
            <div className="bg-slate-950/90 border-t border-slate-800 px-4 py-2.5 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                {verTodasPrendasSucursal
                  ? `Mostrando las ${filasPrendasSucursal.length} combinaciones`
                  : `Mostrando ${LIMITE_FILAS_PRENDAS_SUCURSAL} de ${filasPrendasSucursal.length} combinaciones`}
              </span>
              <button
                type="button"
                onClick={() => setVerTodasPrendasSucursal((prev) => !prev)}
                className="text-xs font-black text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                {verTodasPrendasSucursal ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" /> Mostrar menos
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" /> Leer más... (+{filasOcultasPrendas})
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* PERSONAL Y CONTROL DE ACCESOS + BITACORA DE AUDITORIA Y MOVIMIENTOS SENSIBLES (Solo Admin) */}
      {esAdmin && (
        <>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
                  <ShieldCheck className="w-5 h-5 text-sky-400" /> PERSONAL Y CONTROL DE ACCESOS
                </h2>
                <p className="text-xs text-slate-400">
                  Agregá integrantes nuevos, editá nombre, rol, teléfono o sucursal de cada empleado y definí el tope de descuento.
                </p>
              </div>

              <form
                onSubmit={handleGuardarSeguridad}
                className="flex flex-wrap items-end gap-2 bg-slate-950 border border-slate-800 p-3 rounded-xl text-xs"
              >
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Tope Descuento Vendedor (%)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={maxDescuentoPct}
                    onChange={(e) => setMaxDescuentoPct(Number(e.target.value.replace(/[^\d.]/g, '')) || 0)}
                    className="w-24 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1 flex items-center gap-1">
                    <KeyRound className="w-3 h-3 text-amber-400" /> PIN Autorización Admin
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={pinAdmin}
                    onChange={(e) => setPinAdmin(e.target.value)}
                    className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono font-bold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={guardandoSeguridad}
                  className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-black px-3.5 py-1.5 rounded-lg cursor-pointer transition-colors"
                >
                  {guardandoSeguridad ? 'Guardando...' : 'Guardar Reglas'}
                </button>
              </form>
            </div>

            <form
              onSubmit={handleCrearEmpleadoPanel}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-2.5 bg-slate-950 border border-slate-800 p-4 rounded-xl text-xs items-end"
            >
              <div>
                <label className="block uppercase font-bold text-slate-400 mb-1">Nombre *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Marco"
                  value={nuevoEmpNombre}
                  onChange={(e) => setNuevoEmpNombre(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block uppercase font-bold text-slate-400 mb-1">Apellido</label>
                <input
                  type="text"
                  placeholder="Ej. Cisterna"
                  value={nuevoEmpApellido}
                  onChange={(e) => setNuevoEmpApellido(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block uppercase font-bold text-slate-400 mb-1">Email de Acceso *</label>
                <input
                  type="email"
                  required
                  placeholder="empleado@gmail.com"
                  value={nuevoEmpEmail}
                  onChange={(e) => setNuevoEmpEmail(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block uppercase font-bold text-slate-400 mb-1">Clave Inicial *</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  placeholder="Mín. 6 caract."
                  value={nuevoEmpPassword}
                  onChange={(e) => setNuevoEmpPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block uppercase font-bold text-slate-400 mb-1">Teléfono</label>
                <input
                  type="text"
                  placeholder="2615551234"
                  value={nuevoEmpTelefono}
                  onChange={(e) => setNuevoEmpTelefono(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block uppercase font-bold text-slate-400 mb-1">Rol & Sucursal</label>
                <div className="flex gap-1.5">
                  <select
                    value={nuevoEmpRol}
                    onChange={(e) => setNuevoEmpRol(e.target.value as any)}
                    className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-white font-bold cursor-pointer"
                  >
                    <option value="vendedor">Vendedor</option>
                    <option value="encargado">Encargado</option>
                    <option value="admin">Admin</option>
                  </select>

                  <select
                    value={nuevoEmpSucursalId}
                    onChange={(e) => setNuevoEmpSucursalId(e.target.value)}
                    className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-white font-semibold cursor-pointer"
                  >
                    {sucursales.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={creandoEmpleado}
                  className="w-full bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-black py-2 px-3 rounded-lg uppercase tracking-wider cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {creandoEmpleado ? 'Creando...' : 'Agregar'}
                </button>
              </div>
            </form>

            <div className="overflow-x-auto border border-slate-800 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase font-bold">
                  <tr>
                    <th className="px-4 py-3">Nombre Completo</th>
                    <th className="px-3 py-3">Rol</th>
                    <th className="px-3 py-3">Teléfono / WhatsApp</th>
                    <th className="px-3 py-3">Sucursal Asignada</th>
                    <th className="px-3 py-3">Estado</th>
                    <th className="px-3 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {usuarios.map((u) => {
                    const editandoEsteUsuario = editandoUserId === u.id;
                    const telMostrar = u.telefono || u.telefono_whatsapp || '';

                    return (
                      <tr key={u.id} className={editandoEsteUsuario ? 'bg-sky-500/5' : 'hover:bg-slate-800/30'}>
                        <td className="px-4 py-3 font-bold text-white">
                          {editandoEsteUsuario ? (
                            <div className="flex flex-wrap gap-1.5">
                              <input
                                type="text"
                                placeholder="Nombre"
                                value={userNombreTemp}
                                onChange={(e) => setUserNombreTemp(e.target.value)}
                                className="w-32 bg-slate-950 border border-sky-500 rounded-lg px-2.5 py-1 text-white text-xs focus:outline-none"
                                autoFocus
                              />
                              <input
                                type="text"
                                placeholder="Apellido"
                                value={userApellidoTemp}
                                onChange={(e) => setUserApellidoTemp(e.target.value)}
                                className="w-36 bg-slate-950 border border-sky-500 rounded-lg px-2.5 py-1 text-white text-xs focus:outline-none"
                              />
                            </div>
                          ) : (
                            <div>
                              <span>
                                {u.nombre} {u.apellido || ''}
                              </span>
                              {u.email && (
                                <span className="block text-[11px] font-normal text-slate-400">
                                  {u.email}
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-3">
                          {editandoEsteUsuario ? (
                            <select
                              value={userRolTemp}
                              onChange={(e) => setUserRolTemp(e.target.value)}
                              className="bg-slate-950 border border-sky-500 text-white text-xs rounded-lg px-2 py-1 font-bold uppercase cursor-pointer"
                            >
                              <option value="vendedor">Vendedor</option>
                              <option value="encargado">Encargado</option>
                              <option value="admin">Admin</option>
                            </select>
                          ) : (
                            <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-sky-400">
                              {u.rol}
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3">
                          {editandoEsteUsuario ? (
                            <input
                              type="text"
                              placeholder="Ej. 2615551234"
                              value={userTelTemp}
                              onChange={(e) => setUserTelTemp(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleGuardarUsuarioEnFila(u.id);
                                }
                              }}
                              className="w-36 bg-slate-950 border border-sky-500 rounded-lg px-2 py-1 text-white font-mono text-xs focus:outline-none"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => iniciarEdicionUsuario(u)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-sky-500/50 text-xs cursor-pointer transition-colors"
                            >
                              <Phone className="w-3 h-3 text-emerald-400" />
                              {telMostrar ? (
                                <span className="font-mono text-slate-200 font-semibold">{telMostrar}</span>
                              ) : (
                                <span className="text-slate-500 italic">+ Cargar teléfono</span>
                              )}
                            </button>
                          )}
                        </td>

                        <td className="px-3 py-3">
                          {u.rol === 'admin' && !editandoEsteUsuario ? (
                            <span className="text-slate-400 font-semibold italic">Global (Todas)</span>
                          ) : (
                            <select
                              value={u.sucursal_id || ''}
                              onChange={(e) => handleCambiarSucursalUsuario(u.id, e.target.value)}
                              className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded px-2 py-1 focus:outline-none focus:border-sky-500 font-semibold cursor-pointer"
                            >
                              {sucursales.map((s) => (
                                <option key={s.id} value={s.id} className="bg-slate-900">
                                  {s.nombre}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>

                        <td className="px-3 py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              u.activo
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {u.activo ? 'Habilitado' : 'Pendiente / Inactivo'}
                          </span>
                        </td>

                        <td className="px-3 py-3 text-right">
                          {editandoEsteUsuario ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={guardandoUserId === u.id}
                                onClick={() => handleGuardarUsuarioEnFila(u.id)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                title="Guardar cambios"
                              >
                                <Check className="w-3.5 h-3.5" />
                                {guardandoUserId === u.id ? '...' : 'Guardar'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditandoUserId(null)}
                                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-bold inline-flex items-center cursor-pointer"
                                title="Cancelar"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => iniciarEdicionUsuario(u)}
                                className="p-1.5 bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-slate-300 rounded-lg cursor-pointer"
                                title="Editar nombre, rol o teléfono"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {u.activo ? (
                                <button
                                  type="button"
                                  onClick={() => handleCambiarEstadoUsuario(u.id, false)}
                                  className="px-2.5 py-1 bg-slate-800 hover:bg-rose-950 text-rose-400 rounded text-[11px] font-bold cursor-pointer"
                                >
                                  Suspender
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleCambiarEstadoUsuario(u.id, true)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-bold cursor-pointer"
                                >
                                  Aprobar Cuenta
                                </button>
                              )}

                              {u.id !== perfil?.id && (
                                <button
                                  type="button"
                                  disabled={eliminandoUserId === u.id}
                                  onClick={() => handleEliminarUsuario(u)}
                                  className="p-1.5 bg-slate-800 hover:bg-rose-600 disabled:opacity-50 text-rose-400 hover:text-white rounded-lg cursor-pointer transition-colors"
                                  title="Eliminar integrante"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2 uppercase">
                <History className="w-5 h-5 text-amber-400" />
                BITACORA DE AUDITORIA Y MOVIMIENTOS SENSIBLES
              </h2>
              <p className="text-xs text-slate-400">
                Registro inalterable de anulaciones de tickets, ajustes de stock manuales, cambios de cobro y descuentos autorizados.
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-800 rounded-lg max-h-80">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase font-bold sticky top-0">
                  <tr>
                    <th className="px-4 py-3">Fecha & Hora</th>
                    <th className="px-3 py-3">Usuario</th>
                    <th className="px-3 py-3">Evento</th>
                    <th className="px-3 py-3">Detalle de Operación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {logsAuditoria.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-6 text-slate-500">
                        No se registran eventos de seguridad recientes.
                      </td>
                    </tr>
                  ) : (
                    logsAuditoria.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/30">
                        <td className="px-4 py-2.5 font-mono text-slate-400 whitespace-nowrap">
                          {new Date(log.created_at).toLocaleDateString()}{' '}
                          {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} hs
                        </td>
                        <td className="px-3 py-2.5 font-bold text-sky-400 whitespace-nowrap">
                          {log.usuario_nombre}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-slate-950 border border-slate-700 text-amber-400">
                            {log.accion.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-slate-300">{log.detalle}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal Auditoría de Ticket */}
      {ventaSeleccionada && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black uppercase text-white flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-sky-400" />
                  Auditoría de Ticket
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">ID: {ventaSeleccionada.id}</p>
              </div>
              <button
                onClick={() => setVentaSeleccionada(null)}
                className="text-slate-400 hover:text-white text-lg font-bold cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 uppercase font-bold text-[10px]">Sucursal & Vendedor</span>
                <p className="font-bold text-slate-200 mt-0.5">{ventaSeleccionada.sucursales?.nombre}</p>
                <p className="text-sky-400">
                  {ventaSeleccionada.perfiles ? `${ventaSeleccionada.perfiles.nombre} ${ventaSeleccionada.perfiles.apellido || ''}` : 'Vendedor Mostrador'}
                </p>
              </div>

              <div className="text-right">
                <span className="text-slate-500 uppercase font-bold text-[10px]">Fecha & Hora</span>
                <p className="font-bold text-slate-200 mt-0.5">
                  {new Date(ventaSeleccionada.created_at).toLocaleDateString()}
                </p>
                <p className="text-slate-400">
                  {new Date(ventaSeleccionada.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} hs
                </p>
              </div>
            </div>

            {contextoTicketAudit?.logCercano &&
              ['CAMBIO_TALLE', 'CAMBIO_PRENDA', 'RESERVA_SENIA_REGISTRADA', 'RESERVA_ENTREGADA'].includes(
                contextoTicketAudit.logCercano.accion
              ) && (
                <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs space-y-1">
                  <p className="font-black uppercase text-[10px] text-sky-400">
                    Trazabilidad de {contextoTicketAudit.logCercano.accion.replace(/_/g, ' ')}
                  </p>
                  <p className="text-slate-200 leading-relaxed">
                    {contextoTicketAudit.logCercano.detalle}
                  </p>
                </div>
              )}

            {contextoTicketAudit?.reservaCercana && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-1.5">
                <p className="font-black uppercase text-[10px] text-amber-400">
                  Detalle de Reserva / Seña
                </p>
                <p className="text-slate-200 font-semibold">
                  Cliente: {contextoTicketAudit.reservaCercana.clientes?.nombre || 'Cliente Mostrador'}
                  {contextoTicketAudit.reservaCercana.clientes?.telefono_whatsapp
                    ? ` (${contextoTicketAudit.reservaCercana.clientes.telefono_whatsapp})`
                    : ''}
                </p>
                {(contextoTicketAudit.reservaCercana.reservas_detalle || []).map((rd: any, rIdx: number) => (
                  <p key={rIdx} className="text-slate-300">
                    • {rd.cantidad}x {rd.variantes?.productos?.nombre || 'Prenda'} ({rd.variantes?.color || ''} · Talle{' '}
                    {rd.variantes?.talles_catalogo?.etiqueta || ''})
                  </p>
                ))}
                <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
                  Total: ${Number(contextoTicketAudit.reservaCercana.total_reserva || 0).toLocaleString()} · Seña: $
                  {Number(contextoTicketAudit.reservaCercana.monto_senia || 0).toLocaleString()} · Saldo pendiente: $
                  {Number(contextoTicketAudit.reservaCercana.saldo_pendiente || 0).toLocaleString()}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-xs uppercase font-bold text-slate-400">Prendas en el Ticket</h4>
              <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl bg-slate-950/60 p-2 max-h-48 overflow-y-auto">
                {ventaSeleccionada.ventas_detalle && ventaSeleccionada.ventas_detalle.length > 0 ? (
                  ventaSeleccionada.ventas_detalle.map((d: any) => (
                    <div key={d.id} className="py-2 px-2 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-white">{d.variantes?.productos?.nombre}</p>
                        <p className="text-[11px] text-slate-400">
                          {d.variantes?.color} · Talle {d.variantes?.talles_catalogo?.etiqueta} (×{d.cantidad})
                        </p>
                      </div>
                      <span className="font-mono font-bold text-slate-200">
                        ${Number(d.subtotal_linea).toLocaleString()}
                      </span>
                    </div>
                  ))
                ) : contextoTicketAudit?.reservaCercana?.reservas_detalle?.length ? (
                  contextoTicketAudit.reservaCercana.reservas_detalle.map((rd: any, idx: number) => (
                    <div key={idx} className="py-2 px-2 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-white">{rd.variantes?.productos?.nombre || 'Prenda Reservada'}</p>
                        <p className="text-[11px] text-slate-400">
                          {rd.variantes?.color || ''} · Talle {rd.variantes?.talles_catalogo?.etiqueta || ''} (×{rd.cantidad})
                        </p>
                      </div>
                      <span className="font-mono font-bold text-slate-200">
                        ${Number(ventaSeleccionada.total_final).toLocaleString()}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="py-3 text-center text-xs text-slate-500">Sin ítems adicionales en el ticket.</p>
                )}
              </div>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-bold uppercase text-[10px]">Método de Pago Registrado:</span>
                {esAdmin && !editandoMetodo && (
                  <button
                    onClick={() => setEditandoMetodo(true)}
                    className="text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1 cursor-pointer text-[11px]"
                  >
                    <Edit2 className="w-3 h-3" /> Editar
                  </button>
                )}
                {esAdmin && editandoMetodo && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleGuardarMetodoPago}
                      className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-0.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Guardar
                    </button>
                    <button
                      onClick={() => setEditandoMetodo(false)}
                      className="text-slate-400 hover:text-slate-200 ml-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {!editandoMetodo ? (
                <p className="font-bold text-slate-200 capitalize text-sm">
                  {ventaSeleccionada.metodo_pago === 'transferencia' ? 'Mercado Pago / Transferencia' : ventaSeleccionada.metodo_pago}
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {(['efectivo', 'transferencia', 'debito', 'credito', 'mixto'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setNuevoMetodoPago(m)}
                      className={`py-1 px-2 rounded border text-[11px] font-bold capitalize cursor-pointer transition-colors ${
                        nuevoMetodoPago === m
                          ? 'bg-sky-500 border-sky-400 text-slate-950'
                          : 'bg-slate-900 border-slate-800 text-slate-300'
                      }`}
                    >
                      {m === 'transferencia' ? 'MP / Transf.' : m}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex justify-between items-baseline pt-2 border-t border-slate-800 text-sm">
                <span className="font-bold text-slate-300">Total Cobrado:</span>
                <span className="font-black text-emerald-400 text-base font-mono">
                  ${Number(ventaSeleccionada.total_final).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
              <div className="flex items-center gap-3">
                <a
                  href={`/ticket/${ventaSeleccionada.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Ver Comprobante
                </a>

                {esAdmin && ventaSeleccionada.estado !== 'anulada' && (
                  <button
                    type="button"
                    disabled={anulandoVenta}
                    onClick={handleAnularVenta}
                    className="text-xs bg-rose-500/10 hover:bg-rose-600 border border-rose-500/30 text-rose-400 hover:text-white px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    {anulandoVenta ? 'Anulando...' : 'Anular Ticket'}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setVentaSeleccionada(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};