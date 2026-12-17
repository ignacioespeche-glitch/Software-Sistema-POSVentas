import { useState, useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { registrarAuditoria } from '../lib/auditoria';
import type { Categoria } from '../types/database';
import {
  Boxes,
  Plus,
  Save,
  Search,
  Check,
  AlertCircle,
  Loader2,
  Edit2,
  Trash2,
  X,
  Barcode,
  Printer,
  Sparkles
} from 'lucide-react';

interface TalleCatalogo {
  id: string;
  etiqueta: string;
  tipo_curva: 'superior' | 'numerico' | 'unico';
  orden: number;
}

interface ProveedorSimple {
  id: string;
  nombre: string;
  es_concesion: boolean;
  porcentaje_defecto: number;
}

interface EtiquetaActiva {
  productoNombre: string;
  varianteTexto: string;
  barcode: string;
  stockInicial: number;
}

const COLORES_SUGERIDOS = ['Negro', 'Blanco', 'Gris', 'Arena', 'Azul', 'Verde'];
const LIMITE_PRODUCTOS_GRATIS = 5;

const sanitizarDecimal = (valor: string) =>
  valor.replace(',', '.').replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');

const CLASES_SIN_FLECHAS =
  '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

const Etiqueta40x25 = ({
  productoNombre,
  varianteTexto,
  barcode
}: {
  productoNombre: string;
  varianteTexto: string;
  barcode: string;
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (svgRef.current && barcode) {
      try {
        JsBarcode(svgRef.current, barcode, {
          format: 'CODE128',
          width: 1.4,
          height: 32,
          displayValue: true,
          fontSize: 10,
          margin: 0,
          background: '#ffffff',
          lineColor: '#000000'
        });
      } catch {
        // Si el código tiene caracteres incompatibles, evitamos romper el render
      }
    }
  }, [barcode]);

  return (
    <div className="gemi-label-40x25 bg-white text-black flex flex-col items-center justify-between overflow-hidden">
      <div className="w-full truncate text-center text-[7pt] font-bold uppercase leading-tight">
        {productoNombre} · {varianteTexto}
      </div>
      <div className="w-full flex-1 flex items-center justify-center px-[3mm]">
        <svg ref={svgRef} className="max-w-full max-h-full" />
      </div>
    </div>
  );
};

export const CatalogoStockView = () => {
  const { perfil, sucursalActiva, empresa } = useAuth();
  const esAdmin = perfil?.rol === 'admin';
  const puedeGestionarCatalogo = Boolean(perfil?.id);
  const esPlanGratis = (empresa as any)?.plan_tier === 'gratis';

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [talles, setTalles] = useState<TalleCatalogo[]>([]);
  const [proveedores, setProveedores] = useState<ProveedorSimple[]>([]);
  const [productos, setProductos] = useState<any[]>([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState<any | null>(null);

  const [nuevoColor, setNuevoColor] = useState('');
  const [nuevoTalleId, setNuevoTalleId] = useState('');
  const [agregandoTalle, setAgregandoTalle] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const [nuevaCatNombre, setNuevaCatNombre] = useState('');
  const [creandoCat, setCreandoCat] = useState(false);

  const [mostrarModalNuevo, setMostrarModalNuevo] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevaCategoriaId, setNuevaCategoriaId] = useState('');
  const [nuevoCosto, setNuevoCosto] = useState('');
  const [nuevoPrecioVenta, setNuevoPrecioVenta] = useState('');
  const [nuevoEsConcesion, setNuevoEsConcesion] = useState(false);
  const [nuevoProveedorId, setNuevoProveedorId] = useState('');
  const [nuevoTipoConcesion, setNuevoTipoConcesion] = useState<'porcentaje' | 'monto_fijo'>('porcentaje');
  const [nuevoPorcentajeConcesion, setNuevoPorcentajeConcesion] = useState('70');
  const [nuevoMontoFijoConcesion, setNuevoMontoFijoConcesion] = useState('');
  const [tallesSeleccionadosIds, setTallesSeleccionadosIds] = useState<string[]>([]);
  const [coloresSeleccionados, setColoresSeleccionados] = useState<string[]>([]);
  const [colorInputModal, setColorInputModal] = useState('');
  const [creandoProducto, setCreandoProducto] = useState(false);
  const [errorModal, setErrorModal] = useState<string | null>(null);

  const [mostrarModalEditar, setMostrarModalEditar] = useState(false);
  const [editNombre, setEditNombre] = useState('');
  const [editCategoriaId, setEditCategoriaId] = useState('');
  const [editCosto, setEditCosto] = useState('');
  const [editPrecioVenta, setEditPrecioVenta] = useState('');
  const [editEsConcesion, setEditEsConcesion] = useState(false);
  const [editProveedorId, setEditProveedorId] = useState('');
  const [editTipoConcesion, setEditTipoConcesion] = useState<'porcentaje' | 'monto_fijo'>('porcentaje');
  const [editPorcentajeConcesion, setEditPorcentajeConcesion] = useState('70');
  const [editMontoFijoConcesion, setEditMontoFijoConcesion] = useState('');
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  const [mostrarModalEliminar, setMostrarModalEliminar] = useState(false);
  const [eliminandoProducto, setEliminandoProducto] = useState(false);

  const [matrizValores, setMatrizValores] = useState<{ [varianteId: string]: string }>({});
  const [mostrarCodigosBarras, setMostrarCodigosBarras] = useState(false);
  const [codigosBarras, setCodigosBarras] = useState<{ [varianteId: string]: string }>({});
  const [generandoBarcodeId, setGenerandoBarcodeId] = useState<string | null>(null);

  const [etiquetaActiva, setEtiquetaActiva] = useState<EtiquetaActiva | null>(null);
  const [copiasEtiqueta, setCopiasEtiqueta] = useState<number>(1);

  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'error' | 'exito'; texto: string } | null>(null);

  const sucursalEfectivaId = esAdmin
    ? (sucursalActiva?.id || perfil?.sucursal_id)
    : (perfil?.sucursal_id || sucursalActiva?.id);

  const sucursalEfectivaNombre = sucursalActiva?.nombre || 'Sucursal Asignada';
  const alcanzoLimiteGratis = esPlanGratis && productos.length >= LIMITE_PRODUCTOS_GRATIS;

  useEffect(() => {
    if (empresa?.id && sucursalEfectivaId) {
      cargarDatosMaestros();
      cargarProductos();
    }
  }, [empresa?.id, sucursalEfectivaId]);

  useEffect(() => {
    if (productoSeleccionado && sucursalEfectivaId) {
      cargarMatrizValores(productoSeleccionado);
      const actualesIds = new Set(
        (productoSeleccionado.variantes || []).map((v: any) => v.talle_id)
      );
      const faltante = talles.find((t) => !actualesIds.has(t.id));
      setNuevoTalleId(faltante ? faltante.id : (talles[0]?.id || ''));
    }
  }, [productoSeleccionado, sucursalEfectivaId, talles]);

  const cargarDatosMaestros = async () => {
    if (!empresa?.id || !sucursalEfectivaId) return;

    const [resCat, resTalles, resProvs] = await Promise.all([
      supabase
        .from('categorias')
        .select('*')
        .eq('empresa_id', empresa.id)
        .or(`sucursal_id.eq.${sucursalEfectivaId},sucursal_id.is.null`)
        .order('orden'),
      supabase.from('talles_catalogo').select('*').order('orden'),
      supabase
        .from('proveedores')
        .select('id, nombre, es_concesion, porcentaje_defecto')
        .eq('empresa_id', empresa.id)
        .eq('activo', true)
        .order('nombre')
    ]);

    if (resCat.data) {
      setCategorias(resCat.data as Categoria[]);
      if (resCat.data.length > 0 && !nuevaCategoriaId) {
        setNuevaCategoriaId(resCat.data[0].id);
      }
    }
    if (resTalles.data) {
      setTalles(resTalles.data as TalleCatalogo[]);
    }
    if (resProvs.data) {
      setProveedores(resProvs.data as ProveedorSimple[]);
    }
  };

  const cargarProductos = async (seleccionarId?: string) => {
    if (!sucursalEfectivaId || !empresa?.id) return;

    const { data } = await supabase
      .from('productos')
      .select(`
        *,
        categorias (id, nombre),
        proveedores (id, nombre, porcentaje_defecto),
        productos_precios_sucursal (
          id,
          sucursal_id,
          precio_costo,
          precio_venta
        ),
        variantes (
          id,
          color,
          sku_interno,
          barcode,
          talle_id,
          talles_catalogo (id, etiqueta, orden, tipo_curva),
          stock_sucursal (cantidad, sucursal_id)
        )
      `)
      .eq('empresa_id', empresa.id)
      .eq('sucursal_id', sucursalEfectivaId)
      .eq('activo', true)
      .order('nombre');

    if (data) {
      setProductos(data);
      if (seleccionarId) {
        const encontrado = data.find((p) => p.id === seleccionarId);
        if (encontrado) {
          setProductoSeleccionado(encontrado);
          return;
        }
      }
      if (data.length > 0 && !productoSeleccionado) {
        setProductoSeleccionado(data[0]);
      } else if (productoSeleccionado) {
        const prodActualizado = data.find((p) => p.id === productoSeleccionado.id);
        setProductoSeleccionado(prodActualizado || (data.length > 0 ? data[0] : null));
      } else if (data.length === 0) {
        setProductoSeleccionado(null);
      }
    }
  };

  const formatearBadgeConcesion = (prod: any) => {
    if (!prod?.es_concesion) return null;
    if (prod.tipo_concesion === 'monto_fijo') {
      return `Concesión $${Number(prod.monto_concesion_fijo || 0).toLocaleString()}`;
    }
    return `Concesión ${prod.porcentaje_concesion ?? 0}%`;
  };

  const handleCrearCategoriaRapida = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empresa?.id || !sucursalEfectivaId || !nuevaCatNombre.trim()) return;

    setCreandoCat(true);
    const { data: creada, error } = await supabase
      .from('categorias')
      .insert({
        empresa_id: empresa.id,
        sucursal_id: sucursalEfectivaId,
        nombre: nuevaCatNombre.trim(),
        orden: categorias.length + 1
      })
      .select()
      .single();
    setCreandoCat(false);

    if (error) {
      setErrorModal('Error creando categoría: ' + error.message);
      return;
    }

    setNuevaCatNombre('');
    await cargarDatosMaestros();
    if (creada) {
      handleCambiarCategoriaModal(creada.id, true);
    }
  };

  const obtenerPreciosSucursal = (prod: any) => {
    const precioEspecifico = prod?.productos_precios_sucursal?.find(
      (ps: any) => ps.sucursal_id === sucursalEfectivaId
    );

    return {
      costo: precioEspecifico ? Number(precioEspecifico.precio_costo || 0) : Number(prod?.precio_costo || 0),
      venta: precioEspecifico ? Number(precioEspecifico.precio_venta || 0) : Number(prod?.precio_venta || 0)
    };
  };

  const cargarMatrizValores = (prod: any) => {
    const mapaStock: { [key: string]: string } = {};
    const mapaBarcodes: { [key: string]: string } = {};
    prod.variantes?.forEach((v: any) => {
      const stock = v.stock_sucursal?.find((s: any) => s.sucursal_id === sucursalEfectivaId)?.cantidad || 0;
      mapaStock[v.id] = stock > 0 ? String(stock) : '';
      mapaBarcodes[v.id] = v.barcode || '';
    });
    setMatrizValores(mapaStock);
    setCodigosBarras(mapaBarcodes);
  };

  const handleGenerarBarcodeVariante = async (varianteId: string) => {
    setGenerandoBarcodeId(varianteId);
    setMensaje(null);
    const { data, error } = await supabase.rpc('generate_internal_barcode');
    setGenerandoBarcodeId(null);

    if (error || !data) {
      const fallback = `20${Date.now().toString().slice(-8)}`;
      setCodigosBarras((prev) => ({ ...prev, [varianteId]: fallback }));
      return;
    }

    setCodigosBarras((prev) => ({ ...prev, [varianteId]: String(data) }));
  };

  const abrirModalEtiqueta = (variante: any) => {
    if (!productoSeleccionado) return;
    const codigoActual = (codigosBarras[variante.id] ?? variante.barcode ?? '').trim();
    if (!codigoActual) {
      setMensaje({
        tipo: 'error',
        texto: 'Primero cargá o generá un código de barras para esa variante y guardá.'
      });
      return;
    }
    const stockActual =
      variante.stock_sucursal?.find((s: any) => s.sucursal_id === sucursalEfectivaId)?.cantidad || 0;
    const textoVariante = `${variante.color} · T.${variante.talles_catalogo?.etiqueta || 'U'}`;

    setCopiasEtiqueta(stockActual > 0 ? stockActual : 1);
    setEtiquetaActiva({
      productoNombre: productoSeleccionado.nombre,
      varianteTexto: textoVariante,
      barcode: codigoActual,
      stockInicial: stockActual
    });
  };

  const obtenerTipoCurvaPorCategoria = (catId: string): 'superior' | 'numerico' | 'unico' => {
    const cat = categorias.find((c) => c.id === catId);
    if (!cat) return 'superior';
    const nom = cat.nombre.toLowerCase();

    if (nom.includes('pantalon') || nom.includes('bermuda') || nom.includes('denim') || nom.includes('jean')) {
      return 'numerico';
    }
    if (nom.includes('accesorio') || nom.includes('gorra') || nom.includes('media')) {
      return 'unico';
    }
    return 'superior';
  };

  const obtenerTallesParaCurva = (curva: 'superior' | 'numerico' | 'unico') => {
    const filtrados = talles.filter((t) => t.tipo_curva === curva);
    return filtrados.length > 0 ? filtrados : talles;
  };

  const handleCambiarCategoriaModal = (catId: string, acumularExistentes = true) => {
    setNuevaCategoriaId(catId);
    setErrorModal(null);
    if (!acumularExistentes) {
      setTallesSeleccionadosIds([]);
    }
  };

  const toggleTalleSeleccionado = (talleId: string) => {
    setErrorModal(null);
    setTallesSeleccionadosIds((prev) =>
      prev.includes(talleId) ? prev.filter((id) => id !== talleId) : [...prev, talleId]
    );
  };

  const agregarColorAModal = (valorCrudo: string) => {
    const limpio = valorCrudo.trim();
    if (!limpio) return;
    const capitalizado = limpio.charAt(0).toUpperCase() + limpio.slice(1);
    const yaExiste = coloresSeleccionados.some(
      (c) => c.toLowerCase() === capitalizado.toLowerCase()
    );
    if (!yaExiste) {
      setColoresSeleccionados((prev) => [...prev, capitalizado]);
    }
    setColorInputModal('');
    setErrorModal(null);
  };

  const quitarColorDeModal = (colorAQuitar: string) => {
    setColoresSeleccionados((prev) => prev.filter((c) => c !== colorAQuitar));
  };

  const handleCrearProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorModal(null);
    setMensaje(null);

    if (!puedeGestionarCatalogo) return;

    if (!sucursalEfectivaId || !empresa?.id) {
      setErrorModal('No se detectó la sucursal o la empresa asignada del usuario.');
      return;
    }

    if (!nuevoNombre.trim() || !nuevaCategoriaId || !nuevoPrecioVenta) {
      setErrorModal('Completá el nombre, categoría y precio de venta.');
      return;
    }

    if (tallesSeleccionadosIds.length === 0) {
      setErrorModal('Tenés que marcar al menos un talle para este producto.');
      return;
    }

    const listaColoresFinal = [...coloresSeleccionados];
    if (colorInputModal.trim()) {
      const limpio = colorInputModal.trim();
      const cap = limpio.charAt(0).toUpperCase() + limpio.slice(1);
      if (!listaColoresFinal.some((c) => c.toLowerCase() === cap.toLowerCase())) {
        listaColoresFinal.push(cap);
      }
    }

    if (listaColoresFinal.length === 0) {
      setErrorModal('Agregá al menos un color para la prenda (ej. Blanco, Negro, Gris).');
      return;
    }

    const costoNumerico = nuevoCosto.trim() ? parseFloat(nuevoCosto) : 0;
    const ventaNumerica = parseFloat(nuevoPrecioVenta);
    const pctConcesionNum =
      nuevoEsConcesion && nuevoTipoConcesion === 'porcentaje'
        ? Math.min(100, Math.max(0, parseFloat(nuevoPorcentajeConcesion) || 0))
        : null;
    const montoFijoNum =
      nuevoEsConcesion && nuevoTipoConcesion === 'monto_fijo'
        ? Math.max(0, parseFloat(nuevoMontoFijoConcesion) || 0)
        : 0;

    setCreandoProducto(true);

    try {
      const { data: existente } = await supabase
        .from('productos')
        .select('*')
        .eq('empresa_id', empresa.id)
        .eq('sucursal_id', sucursalEfectivaId)
        .ilike('nombre', nuevoNombre.trim())
        .maybeSingle();

      if (!existente && esPlanGratis) {
        const { count: totalActivos } = await supabase
          .from('productos')
          .select('id', { count: 'exact', head: true })
          .eq('empresa_id', empresa.id)
          .eq('sucursal_id', sucursalEfectivaId)
          .eq('activo', true);

        if ((totalActivos || 0) >= LIMITE_PRODUCTOS_GRATIS) {
          setErrorModal(
            `El Plan Gratis permite cargar hasta ${LIMITE_PRODUCTOS_GRATIS} productos/prendas por sucursal.`
          );
          setCreandoProducto(false);
          return;
        }
      }

      let prodData = existente;

      if (!prodData) {
        const { data: nuevo, error: prodErr } = await supabase
          .from('productos')
          .insert({
            empresa_id: empresa.id,
            sucursal_id: sucursalEfectivaId,
            nombre: nuevoNombre.trim(),
            categoria_id: nuevaCategoriaId,
            precio_costo: costoNumerico,
            precio_venta: ventaNumerica,
            es_concesion: nuevoEsConcesion,
            proveedor_id: nuevoProveedorId || null,
            tipo_concesion: nuevoTipoConcesion,
            porcentaje_concesion: pctConcesionNum,
            monto_concesion_fijo: montoFijoNum,
            activo: true
          })
          .select()
          .single();

        if (prodErr) throw prodErr;
        prodData = nuevo;
      } else {
        await supabase
          .from('productos')
          .update({
            es_concesion: nuevoEsConcesion,
            proveedor_id: nuevoProveedorId || null,
            tipo_concesion: nuevoTipoConcesion,
            porcentaje_concesion: pctConcesionNum,
            monto_concesion_fijo: montoFijoNum,
            activo: true
          })
          .eq('id', prodData.id);
      }

      await supabase
        .from('productos_precios_sucursal')
        .upsert(
          {
            producto_id: prodData.id,
            sucursal_id: sucursalEfectivaId,
            precio_costo: costoNumerico,
            precio_venta: ventaNumerica,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'producto_id,sucursal_id' }
        );

      const tallesACrear = talles.filter((t) => tallesSeleccionadosIds.includes(t.id));

      for (const colorItem of listaColoresFinal) {
        for (const t of tallesACrear) {
          let { data: varExistente } = await supabase
            .from('variantes')
            .select('*')
            .eq('producto_id', prodData.id)
            .eq('talle_id', t.id)
            .ilike('color', colorItem)
            .maybeSingle();

          if (!varExistente) {
            const skuGenerado = `${prodData.nombre.replace(/\s+/g, '').substring(0, 4).toUpperCase()}-${colorItem.substring(0, 3).toUpperCase()}-${t.etiqueta}-${Date.now().toString().slice(-4)}`;

            const { data: varNueva, error: varErr } = await supabase
              .from('variantes')
              .insert({
                producto_id: prodData.id,
                talle_id: t.id,
                color: colorItem,
                sku_interno: skuGenerado
              })
              .select()
              .single();

            if (varErr) throw varErr;
            varExistente = varNueva;
          }

          if (varExistente) {
            await supabase
              .from('stock_sucursal')
              .upsert(
                {
                  variante_id: varExistente.id,
                  sucursal_id: sucursalEfectivaId,
                  cantidad: 0
                },
                { onConflict: 'variante_id,sucursal_id' }
              );
          }
        }
      }

      if (empresa?.id) {
        await registrarAuditoria({
          empresaId: empresa.id,
          sucursalId: sucursalEfectivaId,
          usuarioId: perfil?.id,
          usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
          accion: 'PRODUCTO_CREADO',
          detalle: `Se cargó "${nuevoNombre.trim()}" en ${sucursalEfectivaNombre} ($${Number(ventaNumerica).toLocaleString()}).`
        });
      }

      setBusqueda('');
      setMostrarModalNuevo(false);
      setNuevoNombre('');
      setNuevoCosto('');
      setNuevoPrecioVenta('');
      setNuevoEsConcesion(false);
      setNuevoProveedorId('');
      setNuevoTipoConcesion('porcentaje');
      setNuevoPorcentajeConcesion('70');
      setNuevoMontoFijoConcesion('');
      setColoresSeleccionados([]);
      setColorInputModal('');
      await cargarProductos(prodData.id);
      setMensaje({ tipo: 'exito', texto: `¡Prenda registrada y seleccionada en ${sucursalEfectivaNombre}!` });
    } catch (err: any) {
      setErrorModal(err.message || 'Error al guardar en la base de datos.');
    } finally {
      setCreandoProducto(false);
    }
  };

  const abrirModalEditar = () => {
    if (!productoSeleccionado || !puedeGestionarCatalogo) return;
    const precios = obtenerPreciosSucursal(productoSeleccionado);
    setEditNombre(productoSeleccionado.nombre);
    setEditCategoriaId(productoSeleccionado.categoria_id);
    setEditCosto(precios.costo > 0 ? precios.costo.toString() : '');
    setEditPrecioVenta(precios.venta.toString());
    setEditEsConcesion(Boolean(productoSeleccionado.es_concesion));
    setEditProveedorId(productoSeleccionado.proveedor_id || '');
    setEditTipoConcesion(productoSeleccionado.tipo_concesion === 'monto_fijo' ? 'monto_fijo' : 'porcentaje');
    setEditPorcentajeConcesion(String(productoSeleccionado.porcentaje_concesion ?? 70));
    setEditMontoFijoConcesion(
      productoSeleccionado.monto_concesion_fijo ? String(productoSeleccionado.monto_concesion_fijo) : ''
    );
    setMostrarModalEditar(true);
  };

  const handleGuardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoSeleccionado || !sucursalEfectivaId || !puedeGestionarCatalogo) return;

    setGuardandoEdicion(true);
    setMensaje(null);

    const costoEditado = editCosto.trim() ? parseFloat(editCosto) : 0;
    const ventaEditada = parseFloat(editPrecioVenta);
    const pctConcesionEdit =
      editEsConcesion && editTipoConcesion === 'porcentaje'
        ? Math.min(100, Math.max(0, parseFloat(editPorcentajeConcesion) || 0))
        : null;
    const montoFijoEdit =
      editEsConcesion && editTipoConcesion === 'monto_fijo'
        ? Math.max(0, parseFloat(editMontoFijoConcesion) || 0)
        : 0;

    try {
      const { error: errProd } = await supabase
        .from('productos')
        .update({
          nombre: editNombre.trim(),
          categoria_id: editCategoriaId,
          es_concesion: editEsConcesion,
          proveedor_id: editProveedorId || null,
          tipo_concesion: editTipoConcesion,
          porcentaje_concesion: pctConcesionEdit,
          monto_concesion_fijo: montoFijoEdit
        })
        .eq('id', productoSeleccionado.id);

      if (errProd) throw errProd;

      const { error: errPrecio } = await supabase
        .from('productos_precios_sucursal')
        .upsert(
          {
            producto_id: productoSeleccionado.id,
            sucursal_id: sucursalEfectivaId,
            precio_costo: costoEditado,
            precio_venta: ventaEditada,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'producto_id,sucursal_id' }
        );

      if (errPrecio) throw errPrecio;

      if (empresa?.id) {
        await registrarAuditoria({
          empresaId: empresa.id,
          sucursalId: sucursalEfectivaId,
          usuarioId: perfil?.id,
          usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
          accion: 'PRECIO_PRODUCTO_EDITADO',
          detalle: `Producto "${editNombre.trim()}" actualizado en ${sucursalEfectivaNombre} (Venta: $${Number(ventaEditada).toLocaleString()}).`
        });
      }

      setMostrarModalEditar(false);
      await cargarProductos(productoSeleccionado.id);
      setMensaje({ tipo: 'exito', texto: `¡Precios actualizados para ${sucursalEfectivaNombre}!` });
    } catch (err: any) {
      setMensaje({ tipo: 'error', texto: err.message || 'Error actualizando los datos de la prenda.' });
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const handleEliminarProducto = async () => {
    if (!productoSeleccionado || !sucursalEfectivaId || !puedeGestionarCatalogo) return;
    setEliminandoProducto(true);
    setMensaje(null);

    try {
      const nombreEliminado = productoSeleccionado.nombre;
      const varianteIds = (productoSeleccionado.variantes || []).map((v: any) => v.id);

      if (varianteIds.length > 0) {
        await supabase
          .from('stock_sucursal')
          .delete()
          .in('variante_id', varianteIds)
          .eq('sucursal_id', sucursalEfectivaId);
      }

      await supabase
        .from('productos_precios_sucursal')
        .delete()
        .eq('producto_id', productoSeleccionado.id)
        .eq('sucursal_id', sucursalEfectivaId);

      await supabase
        .from('productos')
        .update({ activo: false })
        .eq('id', productoSeleccionado.id);

      if (empresa?.id) {
        await registrarAuditoria({
          empresaId: empresa.id,
          sucursalId: sucursalEfectivaId,
          usuarioId: perfil?.id,
          usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
          accion: 'PRODUCTO_DADO_DE_BAJA',
          detalle: `Se dio de baja "${nombreEliminado}" en ${sucursalEfectivaNombre}.`
        });
      }

      setMostrarModalEliminar(false);
      setProductoSeleccionado(null);
      await cargarProductos();
      setMensaje({ tipo: 'exito', texto: `¡Prenda dada de baja en ${sucursalEfectivaNombre}!` });
    } catch (err: any) {
      setMensaje({ tipo: 'error', texto: err.message || 'Error al eliminar la prenda.' });
    } finally {
      setEliminandoProducto(false);
    }
  };

  const handleAgregarColor = async () => {
    if (!productoSeleccionado || !nuevoColor.trim() || !sucursalEfectivaId) return;

    const limpio = nuevoColor.trim();
    const colorFormateado = limpio.charAt(0).toUpperCase() + limpio.slice(1);
    const tallesActualesIds = Array.from(
      new Set(productoSeleccionado.variantes?.map((v: any) => v.talle_id) || [])
    ) as string[];

    const tallesAptos = talles.filter((t) => tallesActualesIds.includes(t.id));

    for (const t of tallesAptos) {
      let { data: varExistente } = await supabase
        .from('variantes')
        .select('*')
        .eq('producto_id', productoSeleccionado.id)
        .eq('talle_id', t.id)
        .ilike('color', colorFormateado)
        .maybeSingle();

      if (!varExistente) {
        const skuGenerado = `${productoSeleccionado.nombre.replace(/\s+/g, '').substring(0, 4).toUpperCase()}-${colorFormateado.substring(0, 3).toUpperCase()}-${t.etiqueta}-${Date.now().toString().slice(-4)}`;

        const { data: varData } = await supabase
          .from('variantes')
          .insert({
            producto_id: productoSeleccionado.id,
            talle_id: t.id,
            color: colorFormateado,
            sku_interno: skuGenerado
          })
          .select()
          .single();

        varExistente = varData;
      }

      if (varExistente) {
        await supabase
          .from('stock_sucursal')
          .upsert(
            {
              variante_id: varExistente.id,
              sucursal_id: sucursalEfectivaId,
              cantidad: 0
            },
            { onConflict: 'variante_id,sucursal_id' }
          );
      }
    }

    setNuevoColor('');
    await cargarProductos(productoSeleccionado.id);
    setMensaje({ tipo: 'exito', texto: `Color "${colorFormateado}" agregado sin borrar el producto.` });
  };

  const handleAgregarTalle = async () => {
    if (!productoSeleccionado || !nuevoTalleId || !sucursalEfectivaId) return;
    const talleObj = talles.find((t) => t.id === nuevoTalleId);
    if (!talleObj) return;

    const coloresBase =
      coloresAgrupados.length > 0
        ? coloresAgrupados
        : ['Negro'];

    setAgregandoTalle(true);
    try {
      for (const colorItem of coloresBase) {
        let { data: varExistente } = await supabase
          .from('variantes')
          .select('*')
          .eq('producto_id', productoSeleccionado.id)
          .eq('talle_id', talleObj.id)
          .ilike('color', colorItem)
          .maybeSingle();

        if (!varExistente) {
          const skuGenerado = `${productoSeleccionado.nombre.replace(/\s+/g, '').substring(0, 4).toUpperCase()}-${colorItem.substring(0, 3).toUpperCase()}-${talleObj.etiqueta}-${Date.now().toString().slice(-4)}`;

          const { data: varNueva, error: varErr } = await supabase
            .from('variantes')
            .insert({
              producto_id: productoSeleccionado.id,
              talle_id: talleObj.id,
              color: colorItem,
              sku_interno: skuGenerado
            })
            .select()
            .single();

          if (varErr) throw varErr;
          varExistente = varNueva;
        }

        if (varExistente) {
          await supabase
            .from('stock_sucursal')
            .upsert(
              {
                variante_id: varExistente.id,
                sucursal_id: sucursalEfectivaId,
                cantidad: 0
              },
              { onConflict: 'variante_id,sucursal_id' }
            );
        }
      }

      await cargarProductos(productoSeleccionado.id);
      setMensaje({ tipo: 'exito', texto: `Talle "${talleObj.etiqueta}" agregado sin borrar el producto.` });
    } catch (err: any) {
      setMensaje({ tipo: 'error', texto: err.message || 'Error agregando talle.' });
    } finally {
      setAgregandoTalle(false);
    }
  };

  const handleEliminarColorDeMatriz = async (colorAEliminar: string) => {
    if (!productoSeleccionado || !sucursalEfectivaId || !puedeGestionarCatalogo) return;
    const confirmar = window.confirm(`¿Quitar el color "${colorAEliminar}" de esta prenda en ${sucursalEfectivaNombre}?`);
    if (!confirmar) return;

    const variantesDelColor = (productoSeleccionado.variantes || []).filter(
      (v: any) => v.color.toLowerCase() === colorAEliminar.toLowerCase()
    );
    const ids = variantesDelColor.map((v: any) => v.id);

    if (ids.length > 0) {
      await supabase
        .from('stock_sucursal')
        .delete()
        .in('variante_id', ids)
        .eq('sucursal_id', sucursalEfectivaId);

      for (const vid of ids) {
        const { count } = await supabase
          .from('stock_sucursal')
          .select('*', { count: 'exact', head: true })
          .eq('variante_id', vid);

        if (!count || count === 0) {
          await supabase.from('variantes').delete().eq('id', vid);
        }
      }
    }

    await cargarProductos(productoSeleccionado.id);
  };

  const handleGuardarStock = async () => {
    if (!productoSeleccionado || !sucursalEfectivaId) return;
    setGuardando(true);
    setMensaje(null);

    try {
      const cambiosLog: string[] = [];

      for (const variante of productoSeleccionado.variantes || []) {
        const barcodeLimpio = (codigosBarras[variante.id] ?? variante.barcode ?? '').trim() || null;
        const barcodeAnterior = (variante.barcode || '').trim() || null;

        if (barcodeLimpio !== barcodeAnterior) {
          const { error: errBarcode } = await supabase
            .from('variantes')
            .update({ barcode: barcodeLimpio })
            .eq('id', variante.id);

          if (errBarcode) {
            if (errBarcode.code === '23505') {
              throw new Error(
                `El código "${barcodeLimpio}" ya está asignado a otra variante (${variante.color} · T.${variante.talles_catalogo?.etiqueta || 'U'}).`
              );
            }
            throw errBarcode;
          }
        }

        const textoValor = matrizValores[variante.id] ?? '';
        const valorInput = textoValor === '' ? 0 : parseInt(textoValor, 10) || 0;
        const stockActual = variante.stock_sucursal?.find((s: any) => s.sucursal_id === sucursalEfectivaId)?.cantidad || 0;
        const finalCalculado = Math.max(0, valorInput);

        if (finalCalculado !== stockActual) {
          cambiosLog.push(
            `${variante.color} T.${variante.talles_catalogo?.etiqueta || 'U'}: ${stockActual} -> ${finalCalculado}`
          );
        }

        await supabase
          .from('stock_sucursal')
          .upsert(
            {
              variante_id: variante.id,
              sucursal_id: sucursalEfectivaId,
              cantidad: finalCalculado,
              updated_at: new Date().toISOString()
            },
            { onConflict: 'variante_id,sucursal_id' }
          );
      }

      if (cambiosLog.length > 0 && empresa?.id) {
        await registrarAuditoria({
          empresaId: empresa.id,
          sucursalId: sucursalEfectivaId,
          usuarioId: perfil?.id,
          usuarioNombre: `${perfil?.nombre || ''} ${perfil?.apellido || ''}`.trim(),
          accion: 'AJUSTE_STOCK_MANUAL',
          detalle: `${productoSeleccionado.nombre} (${sucursalEfectivaNombre}): ${cambiosLog.join(', ')}`
        });
      }

      setMensaje({ tipo: 'exito', texto: `¡Stock guardado en ${sucursalEfectivaNombre}!` });
      await cargarProductos(productoSeleccionado.id);
    } catch (err: any) {
      setMensaje({ tipo: 'error', texto: err.message || 'Error guardando stock.' });
    } finally {
      setGuardando(false);
    }
  };

  const productosFiltrados = productos.filter((p) =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  const coloresAgrupados = Array.from(
    new Set(
      (productoSeleccionado?.variantes || [])
        .filter((v: any) =>
          v.stock_sucursal?.some((s: any) => s.sucursal_id === sucursalEfectivaId)
        )
        .map((v: any) => v.color)
    )
  ) as string[];

  const mapaTalles = new Map<string, TalleCatalogo>();
  productoSeleccionado?.variantes?.forEach((v: any) => {
    if (v.talles_catalogo && !mapaTalles.has(v.talles_catalogo.id)) {
      mapaTalles.set(v.talles_catalogo.id, v.talles_catalogo as TalleCatalogo);
    }
  });

  const tallesDeLaPrenda: TalleCatalogo[] = Array.from(mapaTalles.values()).sort(
    (a, b) => a.orden - b.orden
  );

  const curvaActualModal = obtenerTipoCurvaPorCategoria(nuevaCategoriaId);
  const tallesDisponiblesModal = obtenerTallesParaCurva(curvaActualModal);

  const preciosSeleccionado = productoSeleccionado
    ? obtenerPreciosSucursal(productoSeleccionado)
    : { costo: 0, venta: 0 };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-wide text-white flex items-center gap-2">
            <Boxes className="w-6 h-6 text-sky-400" />
            Catálogo & Matriz de Stock
          </h1>
          <p className="text-sm text-slate-400">
            Control de inventario y precios exclusivo para <strong className="text-sky-400">{sucursalEfectivaNombre}</strong>
            {esPlanGratis && (
              <span className="ml-2 text-xs font-bold text-amber-400">
                · Plan Gratis ({productos.length}/{LIMITE_PRODUCTOS_GRATIS} productos)
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMostrarCodigosBarras((prev) => !prev)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
              mostrarCodigosBarras
                ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title="Mostrar u ocultar campos de código de barras y etiquetas en la matriz"
          >
            <Barcode className="w-4 h-4" />
            <span>Cód. Barras: {mostrarCodigosBarras ? 'ON' : 'OFF'}</span>
          </button>

          {puedeGestionarCatalogo && (
            <button
              type="button"
              disabled={alcanzoLimiteGratis}
              onClick={() => {
                if (alcanzoLimiteGratis) return;
                setMostrarModalNuevo(true);
                setErrorModal(null);
                setTallesSeleccionadosIds([]);
                setColoresSeleccionados([]);
                setColorInputModal('');
                setNuevoEsConcesion(false);
                setNuevoProveedorId('');
                setNuevoTipoConcesion('porcentaje');
                setNuevoPorcentajeConcesion('70');
                setNuevoMontoFijoConcesion('');
                const catInicial = categorias[0]?.id || '';
                handleCambiarCategoriaModal(catInicial, false);
              }}
              className="bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 uppercase tracking-wider transition-colors cursor-pointer shadow-lg"
            >
              <Plus className="w-4 h-4" />
              {alcanzoLimiteGratis ? `Límite ${LIMITE_PRODUCTOS_GRATIS} prod. alcanzado` : 'Nuevo Producto Base'}
            </button>
          )}
        </div>
      </div>

      {esPlanGratis && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center justify-between gap-2">
          <span>
            Estás en el <strong>Plan Gratis</strong>: podés cargar y probar con hasta <strong>{LIMITE_PRODUCTOS_GRATIS} productos/prendas</strong> en {sucursalEfectivaNombre} ({productos.length} de {LIMITE_PRODUCTOS_GRATIS} usados).
          </span>
        </div>
      )}

      {mensaje && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
            mensaje.tipo === 'error'
              ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
              : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
          }`}
        >
          {mensaje.tipo === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <Check className="w-4 h-4 shrink-0" />
          )}
          <span>{mensaje.texto}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              placeholder={`Buscar en ${sucursalEfectivaNombre}...`}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
            {productosFiltrados.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No hay prendas cargadas en {sucursalEfectivaNombre}.
              </div>
            ) : (
              productosFiltrados.map((prod) => {
                const pSucursal = obtenerPreciosSucursal(prod);
                const margen = pSucursal.costo > 0
                  ? Math.round(((pSucursal.venta - pSucursal.costo) / pSucursal.costo) * 100)
                  : null;
                const badgeConc = formatearBadgeConcesion(prod);

                return (
                  <div
                    key={prod.id}
                    onClick={() => setProductoSeleccionado(prod)}
                    className={`p-3 rounded-lg border transition-all cursor-pointer ${
                      productoSeleccionado?.id === prod.id
                        ? 'bg-sky-500/10 border-sky-500/60 shadow-sm'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-white text-xs">{prod.nombre}</h4>
                          {badgeConc && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              {badgeConc}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 uppercase mt-0.5">
                          {prod.categorias?.nombre || 'Sin categoría'}
                          {prod.proveedores?.nombre ? ` · ${prod.proveedores.nombre}` : ''}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-emerald-400 text-xs shrink-0">
                        ${pSucursal.venta.toLocaleString()}
                      </span>
                    </div>

                    {esAdmin && (
                      <div className="mt-2 pt-2 border-t border-slate-900 flex justify-between text-[10px] text-slate-500 font-medium">
                        <span>
                          {pSucursal.costo > 0
                            ? `Costo (${sucursalEfectivaNombre}): $${pSucursal.costo.toLocaleString()}`
                            : 'Costo: Sin cargar'}
                        </span>
                        {margen !== null && (
                          <span className="text-sky-400 font-bold">
                            Margen: +{margen}%
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
          {productoSeleccionado ? (
            <>
              <div className="border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-lg font-black text-white">
                    Matriz de Stock: {productoSeleccionado.nombre}
                  </h2>

                  {productoSeleccionado.es_concesion && (
                    <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      {formatearBadgeConcesion(productoSeleccionado)} · {productoSeleccionado.proveedores?.nombre || 'Proveedor'}
                    </span>
                  )}

                  {puedeGestionarCatalogo && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={abrirModalEditar}
                        title={`Editar precios y concesión para ${sucursalEfectivaNombre}`}
                        className="p-1.5 bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-slate-300 rounded-lg transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setMostrarModalEliminar(true)}
                        title={`Eliminar prenda de ${sucursalEfectivaNombre}`}
                        className="p-1.5 bg-slate-800 hover:bg-rose-600 hover:text-white text-rose-400 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 mt-1 text-xs text-slate-400">
                  <span>Venta actual: <strong className="text-emerald-400 font-mono">${preciosSeleccionado.venta.toLocaleString()}</strong></span>
                  {esAdmin && (
                    <span>
                      Costo:{' '}
                      <strong className="text-slate-200 font-mono">
                        {preciosSeleccionado.costo > 0 ? `$${preciosSeleccionado.costo.toLocaleString()}` : 'Sin cargar'}
                      </strong>
                    </span>
                  )}
                  <span className="text-slate-500">Navegá casilleros con <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-300">Tab</kbd></span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Agregar color (ej. Blanco, Washed, Gris)"
                    value={nuevoColor}
                    onChange={(e) => setNuevoColor(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAgregarColor();
                      }
                    }}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white flex-1 focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={handleAgregarColor}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-3.5 py-2 rounded-lg text-xs cursor-pointer transition-colors shrink-0"
                  >
                    + Color
                  </button>
                </div>

                <div className="flex gap-2">
                  <select
                    value={nuevoTalleId}
                    onChange={(e) => setNuevoTalleId(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white flex-1 focus:outline-none focus:border-sky-500"
                  >
                    {talles.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.tipo_curva === 'unico' ? `Único (${t.etiqueta})` : `Talle ${t.etiqueta}`}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={agregandoTalle || !nuevoTalleId}
                    onClick={handleAgregarTalle}
                    className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-sky-400 font-bold px-3.5 py-2 rounded-lg text-xs cursor-pointer transition-colors shrink-0"
                  >
                    {agregandoTalle ? '...' : '+ Talle'}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-800 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase font-bold">
                    <tr>
                      <th className="px-4 py-3">Color</th>
                      {tallesDeLaPrenda.map((t) => (
                        <th key={t.id} className="px-3 py-3 text-center">
                          {t.tipo_curva === 'unico' ? 'Único' : `Talle ${t.etiqueta}`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {coloresAgrupados.length === 0 ? (
                      <tr>
                        <td colSpan={tallesDeLaPrenda.length + 1} className="text-center py-6 text-slate-500">
                          Agregá un color arriba para comenzar a cargar el stock.
                        </td>
                      </tr>
                    ) : (
                      coloresAgrupados.map((color) => (
                        <tr key={color} className="hover:bg-slate-800/20">
                          <td className="px-4 py-3 font-bold text-white capitalize">
                            <div className="flex items-center gap-2">
                              <span>{color}</span>
                              {puedeGestionarCatalogo && (
                                <button
                                  type="button"
                                  onClick={() => handleEliminarColorDeMatriz(color)}
                                  title={`Quitar color ${color}`}
                                  className="text-slate-600 hover:text-rose-400 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                          {tallesDeLaPrenda.map((t) => {
                            const variante = productoSeleccionado.variantes?.find(
                              (v: any) => v.color.toLowerCase() === color.toLowerCase() && v.talle_id === t.id
                            );

                            if (!variante) {
                              return <td key={t.id} className="text-center text-slate-600">-</td>;
                            }

                            const codigoActual = codigosBarras[variante.id] ?? '';

                            return (
                              <td key={t.id} className="px-2 py-2 text-center align-top">
                                <div className={`flex flex-col items-center gap-1 ${mostrarCodigosBarras ? 'min-w-[116px]' : ''}`}>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    placeholder="0"
                                    value={matrizValores[variante.id] ?? ''}
                                    onChange={(e) => {
                                      const soloDigitos = e.target.value.replace(/\D/g, '');
                                      const limpio = soloDigitos === '' ? '' : String(parseInt(soloDigitos, 10));
                                      setMatrizValores({
                                        ...matrizValores,
                                        [variante.id]: limpio
                                      });
                                    }}
                                    className="w-16 bg-slate-950 border border-slate-700 focus:border-sky-500 rounded px-2 py-1 text-center text-white placeholder-slate-600 font-mono font-bold text-xs focus:outline-none"
                                  />

                                  {mostrarCodigosBarras && (
                                    <>
                                      <div className="flex items-center gap-1 w-full">
                                        <Barcode className="w-3 h-3 text-slate-500 shrink-0" />
                                        <input
                                          type="text"
                                          placeholder="Código"
                                          value={codigoActual}
                                          onChange={(e) =>
                                            setCodigosBarras({
                                              ...codigosBarras,
                                              [variante.id]: e.target.value.trim()
                                            })
                                          }
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') e.preventDefault();
                                          }}
                                          className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded px-1.5 py-0.5 text-[10px] font-mono text-sky-300 placeholder-slate-600 focus:outline-none"
                                        />
                                      </div>

                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          disabled={generandoBarcodeId === variante.id}
                                          onClick={() => handleGenerarBarcodeVariante(variante.id)}
                                          title="Generar código interno único"
                                          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-sky-400 text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer transition-colors"
                                        >
                                          <Sparkles className="w-2.5 h-2.5" />
                                          {generandoBarcodeId === variante.id ? '...' : 'Gen'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => abrirModalEtiqueta(variante)}
                                          title="Ver / imprimir etiqueta 40x25 mm"
                                          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer transition-colors"
                                        >
                                          <Printer className="w-2.5 h-2.5" />
                                          4x2.5
                                        </button>
                                      </div>
                                    </>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  disabled={guardando}
                  onClick={handleGuardarStock}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-extrabold px-6 py-2.5 rounded-lg text-xs flex items-center gap-2 uppercase tracking-wider transition-colors cursor-pointer shadow-lg"
                >
                  <Save className="w-4 h-4" />
                  {guardando ? 'Guardando...' : `Guardar Stock en ${sucursalEfectivaNombre}`}
                </button>
              </div>
            </>
          ) : (
            <div className="py-20 text-center text-slate-500 text-xs">
              Seleccioná un producto de {sucursalEfectivaNombre} o creá uno nuevo.
            </div>
          )}
        </div>
      </div>

      {/* MODAL ETIQUETA 40x25 mm (4 x 2,5 cm) */}
      {etiquetaActiva && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 gemi-print-reset">
          <style>{`
            .gemi-label-40x25 {
              width: 40mm;
              height: 25mm;
              padding: 1.8mm 2mm;
              box-sizing: border-box;
              border: 1px dashed #64748b;
            }
            @media print {
              @page {
                size: 40mm 25mm;
                margin: 0;
              }
              body * {
                visibility: hidden;
              }
              .gemi-print-area, .gemi-print-area * {
                visibility: visible;
              }
              .gemi-print-area {
                position: fixed;
                left: 0;
                top: 0;
                width: 40mm;
              }
              .gemi-label-40x25 {
                border: none;
                page-break-after: always;
                break-after: page;
              }
            }
          `}</style>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl gemi-print-reset">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black uppercase text-white flex items-center gap-2">
                  <Printer className="w-4 h-4 text-emerald-400" />
                  Etiqueta 4 x 2,5 cm (40×25 mm)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {etiquetaActiva.productoNombre} ({etiquetaActiva.varianteTexto})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEtiquetaActiva(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs">
              <label className="font-bold uppercase text-slate-400">
                Cantidad de etiquetas:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={copiasEtiqueta}
                  onChange={(e) => setCopiasEtiqueta(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono font-bold text-center"
                />
                {etiquetaActiva.stockInicial > 0 && (
                  <button
                    type="button"
                    onClick={() => setCopiasEtiqueta(etiquetaActiva.stockInicial)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold text-[11px] cursor-pointer"
                  >
                    Usar stock ({etiquetaActiva.stockInicial})
                  </button>
                )}
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-wrap justify-center gap-2 max-h-60 overflow-y-auto">
              <div className="gemi-print-area">
                {Array.from({ length: copiasEtiqueta }).map((_, i) => (
                  <Etiqueta40x25
                    key={i}
                    productoNombre={etiquetaActiva.productoNombre}
                    varianteTexto={etiquetaActiva.varianteTexto}
                    barcode={etiquetaActiva.barcode}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setEtiquetaActiva(null)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold text-xs cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-lg text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir / Guardar PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR PRODUCTO */}
      {mostrarModalEditar && puedeGestionarCatalogo && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black uppercase text-white flex items-center gap-2">
                  <Edit2 className="w-4 h-4 text-sky-400" /> Editar Precios y Datos
                </h3>
                <p className="text-[11px] text-sky-400 font-semibold mt-0.5">
                  Aplicando únicamente para: {sucursalEfectivaNombre}
                </p>
              </div>
              <button
                onClick={() => setMostrarModalEditar(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGuardarEdicion} className="space-y-4 text-xs">
              <div>
                <label className="block uppercase font-bold text-slate-400 mb-1">Nombre</label>
                <input
                  type="text"
                  required
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block uppercase font-bold text-slate-400 mb-1">Categoría</label>
                <select
                  value={editCategoriaId}
                  onChange={(e) => setEditCategoriaId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-3">
                <label className="flex items-center gap-2 font-bold text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editEsConcesion}
                    onChange={(e) => setEditEsConcesion(e.target.checked)}
                  />
                  Producto a Concesión
                </label>

                {editEsConcesion && (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditTipoConcesion('porcentaje')}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                          editTipoConcesion === 'porcentaje'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        Porcentaje (%)
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditTipoConcesion('monto_fijo')}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                          editTipoConcesion === 'monto_fijo'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        Monto Fijo ($)
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        {editTipoConcesion === 'monto_fijo' ? 'Monto concesionante ($):' : '% Concesionante:'}
                      </span>
                      {editTipoConcesion === 'monto_fijo' ? (
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="Ej. 15000"
                          value={editMontoFijoConcesion}
                          onChange={(e) => setEditMontoFijoConcesion(sanitizarDecimal(e.target.value))}
                          className={`w-28 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono font-bold text-right ${CLASES_SIN_FLECHAS}`}
                        />
                      ) : (
                        <input
                          type="text"
                          inputMode="decimal"
                          value={editPorcentajeConcesion}
                          onChange={(e) => setEditPorcentajeConcesion(sanitizarDecimal(e.target.value))}
                          className={`w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono font-bold text-right ${CLASES_SIN_FLECHAS}`}
                        />
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block uppercase font-bold text-slate-400 mb-1">Proveedor / Concesionante</label>
                  <select
                    value={editProveedorId}
                    onChange={(e) => setEditProveedorId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="">Sin proveedor asignado</option>
                    {proveedores.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase font-bold text-slate-400 mb-1">
                    Costo <span className="text-slate-500 font-normal">(Opcional)</span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Opcional"
                    value={editCosto}
                    onChange={(e) => setEditCosto(sanitizarDecimal(e.target.value))}
                    className={`w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500 ${CLASES_SIN_FLECHAS}`}
                  />
                </div>

                <div>
                  <label className="block uppercase font-bold text-slate-400 mb-1">Precio Venta ($)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={editPrecioVenta}
                    onChange={(e) => setEditPrecioVenta(sanitizarDecimal(e.target.value))}
                    className={`w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500 ${CLASES_SIN_FLECHAS}`}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setMostrarModalEditar(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold cursor-pointer hover:bg-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoEdicion}
                  className="px-5 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black rounded-lg cursor-pointer uppercase tracking-wider transition-colors flex items-center gap-1.5"
                >
                  {guardandoEdicion && <Loader2 className="w-4 h-4 animate-spin" />}
                  {guardandoEdicion ? 'Guardando...' : `Guardar en ${sucursalEfectivaNombre}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ELIMINAR PRODUCTO */}
      {mostrarModalEliminar && puedeGestionarCatalogo && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black uppercase text-white">
                ¿Bajar {productoSeleccionado?.nombre}?
              </h3>
              <p className="text-xs text-slate-400">
                Se quitará el stock y los precios exclusivamente de <strong className="text-white">{sucursalEfectivaNombre}</strong> sin alterar las demás sucursales.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMostrarModalEliminar(false)}
                className="w-1/2 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold cursor-pointer hover:bg-slate-700 text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={eliminandoProducto}
                onClick={handleEliminarProducto}
                className="w-1/2 py-2 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-lg cursor-pointer uppercase tracking-wider text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                {eliminandoProducto && <Loader2 className="w-4 h-4 animate-spin" />}
                {eliminandoProducto ? 'Borrando...' : 'Sí, Quitar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVO PRODUCTO */}
      {mostrarModalNuevo && puedeGestionarCatalogo && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl my-auto">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black uppercase text-white">
                  Crear Prenda ({sucursalEfectivaNombre})
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Definí categoría, talles, colores y precio exclusivo para <strong className="text-sky-400">{sucursalEfectivaNombre}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMostrarModalNuevo(false)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorModal && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorModal}</span>
              </div>
            )}

            <form onSubmit={handleCrearProducto} className="space-y-4 text-xs">
              <div>
                <label className="block uppercase font-bold text-slate-400 mb-1">Nombre de la Prenda</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Remera Boxy Heavy Cotton"
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-2">
                <label className="block uppercase font-bold text-slate-400">Categoría</label>
                {categorias.length > 0 && (
                  <select
                    value={nuevaCategoriaId}
                    onChange={(e) => handleCambiarCategoriaModal(e.target.value, true)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nueva categoría (ej. Remeras, Buzos, Jeans)..."
                    value={nuevaCatNombre}
                    onChange={(e) => setNuevaCatNombre(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    disabled={creandoCat || !nuevaCatNombre.trim()}
                    onClick={handleCrearCategoriaRapida}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-sky-400 font-bold rounded-lg cursor-pointer"
                  >
                    {creandoCat ? '...' : '+ Categoría'}
                  </button>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-3">
                <label className="flex items-center gap-2 font-bold text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nuevoEsConcesion}
                    onChange={(e) => setNuevoEsConcesion(e.target.checked)}
                  />
                  ¿Es a Concesión?
                </label>

                {nuevoEsConcesion && (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setNuevoTipoConcesion('porcentaje')}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                          nuevoTipoConcesion === 'porcentaje'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        Porcentaje (%)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNuevoTipoConcesion('monto_fijo')}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                          nuevoTipoConcesion === 'monto_fijo'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        Monto Fijo ($)
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        {nuevoTipoConcesion === 'monto_fijo' ? 'Monto concesionante ($):' : '% Concesionante:'}
                      </span>
                      {nuevoTipoConcesion === 'monto_fijo' ? (
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="Ej. 15000"
                          value={nuevoMontoFijoConcesion}
                          onChange={(e) => setNuevoMontoFijoConcesion(sanitizarDecimal(e.target.value))}
                          className={`w-28 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono font-bold text-right ${CLASES_SIN_FLECHAS}`}
                        />
                      ) : (
                        <input
                          type="text"
                          inputMode="decimal"
                          value={nuevoPorcentajeConcesion}
                          onChange={(e) => setNuevoPorcentajeConcesion(sanitizarDecimal(e.target.value))}
                          className={`w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono font-bold text-right ${CLASES_SIN_FLECHAS}`}
                        />
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block uppercase font-bold text-slate-400 mb-1">
                    Proveedor / Concesionante
                  </label>
                  <select
                    value={nuevoProveedorId}
                    onChange={(e) => setNuevoProveedorId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="">Sin proveedor asignado</option>
                    {proveedores.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="uppercase font-bold text-slate-400">
                    Talles Disponibles ({tallesSeleccionadosIds.length} seleccionados)
                  </label>
                  {curvaActualModal !== 'unico' && tallesDisponiblesModal.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const todos = tallesDisponiblesModal.map((t) => t.id);
                        const todosMarcados = todos.every((id) => tallesSeleccionadosIds.includes(id));
                        if (todosMarcados) {
                          setTallesSeleccionadosIds((prev) => prev.filter((id) => !todos.includes(id)));
                        } else {
                          setTallesSeleccionadosIds((prev) => Array.from(new Set([...prev, ...todos])));
                        }
                      }}
                      className="text-[11px] text-sky-400 hover:underline font-semibold cursor-pointer"
                    >
                      {tallesDisponiblesModal.every((t) => tallesSeleccionadosIds.includes(t.id))
                        ? 'Desmarcar curva'
                        : 'Marcar todos'}
                    </button>
                  )}
                </div>

                {tallesDisponiblesModal.length === 0 ? (
                  <p className="text-amber-400 text-[11px]">No hay talles cargados en talles_catalogo.</p>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {tallesDisponiblesModal.map((t) => {
                      const seleccionado = tallesSeleccionadosIds.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleTalleSeleccionado(t.id)}
                          className={`py-2 px-1 rounded-lg font-mono font-bold text-xs transition-all cursor-pointer border ${
                            seleccionado
                              ? 'bg-sky-500 border-sky-400 text-slate-950 shadow-sm'
                              : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700 hover:text-slate-300'
                          }`}
                        >
                          {t.etiqueta}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block uppercase font-bold text-slate-400">
                  Colores de la Prenda ({coloresSeleccionados.length})
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ej. Blanco, Negro, Washed, Arena..."
                    value={colorInputModal}
                    onChange={(e) => setColorInputModal(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        agregarColorAModal(colorInputModal);
                      }
                    }}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => agregarColorAModal(colorInputModal)}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg cursor-pointer transition-colors"
                  >
                    + Agregar
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-slate-500">Rápidos:</span>
                  {COLORES_SUGERIDOS.map((sug) => {
                    const activo = coloresSeleccionados.some(
                      (c) => c.toLowerCase() === sug.toLowerCase()
                    );
                    return (
                      <button
                        key={sug}
                        type="button"
                        onClick={() =>
                          activo ? quitarColorDeModal(sug) : agregarColorAModal(sug)
                        }
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer transition-colors ${
                          activo
                            ? 'bg-sky-500/20 border-sky-500 text-sky-400'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {activo ? `✓ ${sug}` : `+ ${sug}`}
                      </button>
                    );
                  })}
                </div>

                {coloresSeleccionados.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {coloresSeleccionados.map((col) => (
                      <span
                        key={col}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-300 font-bold text-[11px]"
                      >
                        {col}
                        <button
                          type="button"
                          onClick={() => quitarColorDeModal(col)}
                          className="text-sky-400 hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase font-bold text-slate-400 mb-1">
                    Costo <span className="text-slate-500 font-normal">(Opcional)</span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Dejar vacío si no se sabe"
                    value={nuevoCosto}
                    onChange={(e) => setNuevoCosto(sanitizarDecimal(e.target.value))}
                    className={`w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500 ${CLASES_SIN_FLECHAS}`}
                  />
                </div>

                <div>
                  <label className="block uppercase font-bold text-slate-400 mb-1">Precio Venta ({sucursalEfectivaNombre}) ($)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    placeholder="Ej. 35000"
                    value={nuevoPrecioVenta}
                    onChange={(e) => setNuevoPrecioVenta(sanitizarDecimal(e.target.value))}
                    className={`w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500 ${CLASES_SIN_FLECHAS}`}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setMostrarModalNuevo(false)}
                  disabled={creandoProducto}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold cursor-pointer hover:bg-slate-700 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creandoProducto}
                  className="px-5 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black rounded-lg cursor-pointer uppercase tracking-wider transition-colors shadow-md flex items-center gap-1.5 disabled:opacity-50"
                >
                  {creandoProducto && <Loader2 className="w-4 h-4 animate-spin" />}
                  {creandoProducto ? 'Guardando...' : `Registrar en ${sucursalEfectivaNombre}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};