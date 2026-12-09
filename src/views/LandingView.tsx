import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { BotonTema } from '../components/BotonTema';
import { supabase } from '../lib/supabase';
import {
  Boxes,
  Store,
  ArrowRight,
  CheckCircle2,
  Lock,
  MessageCircle,
  Sparkles,
  Calendar,
  ShoppingCart,
  Plus,
  Trash2,
  Headphones,
  Check,
  X,
  ChevronDown,
  Receipt,
  UtensilsCrossed,
  FileSpreadsheet,
  Globe,
  Mail,
  Share2,
  ExternalLink,
  Flame,
  Users,
  Rocket,
  WifiOff,
  RefreshCw
} from 'lucide-react';

// =========================================================================
// CONFIGURACIÓN COMERCIAL, REDES Y EQUIPO (Editá esta sección cuando quieras)
// =========================================================================
const WHATSAPP_COMERCIAL: string = ''; // Ej: '5492615551234'
const EMAIL_CONTACTO: string = 'contacto@gemisoftware.com';
const INSTAGRAM_URL: string = 'https://instagram.com';
const FACEBOOK_URL: string = 'https://facebook.com';
const MOSTRAR_DESCUENTO_50: boolean = true;

// Los 3 integrantes detrás de GEMI
const EQUIPO_GEMI = [
  {
    nombre: 'Ignacio',
    rol: 'Estudiante de Ingenieria en Sistemas de Informacion · Producto, Tecnología & GEMI AI',
    bio: 'Estudiante de Ingenieria en Sistemas de Informacion a cargo del desarrollo de GEMI, el punto de venta y las herramientas de inteligencia artificial. Su trabajo es que el sistema sea simple, rápido y seguro de usar todos los días, evitando complicaciones técnicas tanto para quien maneja el negocio como para quienes atienden en el mostrador.',
    iniciales: 'IG'
  },
  {
    nombre: 'Juan Martín',
    rol: 'Empresario del Rubro Textil · Operaciones, Implementación & Rubros',
    bio: 'Dueño de marca de indumentaria con experiencia directa en el día a día del local, el manejo de mercadería, talles, turnos y atención al público. Acompaña paso a paso a cada comercio para que el sistema se adapte a la realidad de la calle y no al revés.',
    iniciales: 'JM'
  },
  {
    nombre: 'Giuliano',
    rol: 'Estudiante de Licenciatura en Marketing Internacional · Atención, Onboarding & Crecimiento',
    bio: 'Estudiante de Licenciatura en Marketing Internacional enfocado en acompañar a cada cliente desde el primer día, ordenar la puesta en marcha del equipo y ayudar a que el negocio venda más y crezca con claridad. Está cerca de cada comercio para escuchar dudas, guiar los primeros pasos y acompañar la expansión de nuevas sucursales.',
    iniciales: 'GI'
  }
];

const MARCAS_ALIADAS = [
  { nombre: 'ASPEN CLOTHING', rubro: 'Streetwear & Indumentaria', activa: true },
  { nombre: 'SOUTH COL', rubro: 'Indumentaria Deportiva', activa: true },
  { nombre: 'TU MARCA ACÁ', rubro: 'Indumentaria o Gastronomía', activa: false },
  { nombre: 'MARCA ALIADA', rubro: 'Comercio & Sucursales', activa: false },
  { nombre: 'TIENDA AMIGA', rubro: 'Comercio Minorista', activa: false },
  { nombre: 'LOCAL GASTRONÓMICO', rubro: 'Próximo rubro en GEMI', activa: false },
];

interface PlanLandingItem {
  id: string;
  nombre: string;
  precioRealMensual: number;
  precioTachado: number;
  instalacion: number;
  primerMes: number;
  subtitulo: string;
  destacado: boolean;
  esGratis?: boolean;
  planTierDestino?: string;
  items: string[];
}

const PLANES_DEFAULT: PlanLandingItem[] = [
  {
    id: 'gratis',
    nombre: 'Plan Gratis',
    precioRealMensual: 0,
    precioTachado: 0,
    instalacion: 0,
    primerMes: 0,
    subtitulo: 'Para probar el sistema en tu negocio con un límite de hasta 5 productos o prendas.',
    destacado: false,
    esGratis: true,
    planTierDestino: 'gratis',
    items: [
      'Hasta 5 productos o prendas cargadas',
      'Prueba real de mostrador, stock y caja',
      'Ideal para conocer el flujo antes de escalar',
      'Sin costo mensual durante la prueba',
      'Listo para pasar a un plan pago cuando crezcas'
    ]
  },
  {
    id: 'base',
    nombre: 'Plan Base',
    precioRealMensual: 55000,
    precioTachado: 110000,
    instalacion: 40000,
    primerMes: 90000,
    subtitulo: 'Ideal para ordenar tu primer local de indumentaria o gastronomía desde el día uno.',
    destacado: false,
    planTierDestino: 'base',
    items: [
      '1 Sucursal operativa + Modo Offline automático',
      'POS de ventas, caja por turno y carga desde Excel',
      'Facturación ARCA y envío de comprobantes por WhatsApp',
      'Calendario de vencimientos y tareas del equipo',
      'Acompañamiento 1 a 1 en configuración'
    ]
  },
  {
    id: 'pro',
    nombre: 'Plan Premium + IA',
    precioRealMensual: 110000,
    precioTachado: 220000,
    instalacion: 55000,
    primerMes: 165000,
    subtitulo: 'Para locales que quieren escalar ventas, IA, tienda online y capacitación en video.',
    destacado: true,
    planTierDestino: 'pro',
    items: [
      'Todo lo del Plan Base',
      'GEMI AI: promociones, márgenes, mapa de calor y piezas gráficas',
      'Integración con tienda online / e-commerce',
      'Capacitaciones en video organizadas por rubro',
      'Acompañamiento prioritario 1 a 1'
    ]
  },
  {
    id: 'multisucursal',
    nombre: 'Plan Multisucursal',
    precioRealMensual: 170000,
    precioTachado: 340000,
    instalacion: 70000,
    primerMes: 240000,
    subtitulo: 'Para marcas y grupos con varias sucursales, traspasos y control centralizado.',
    destacado: false,
    planTierDestino: 'multisucursal',
    items: [
      'Todo lo del Plan Premium + IA',
      'Múltiples sucursales y traspasos de stock con remito',
      'Permisos avanzados por rol y control de caja/márgenes',
      'API para web propia y acceso ampliado a cursos',
      'Soporte y estrategia continua con el equipo'
    ]
  }
];

const ITEMS_DEMO_POR_RUBRO = {
  indumentaria: [
    { id: '1', nombre: 'Remera Boxy Heavy', variante: 'Negro', precio: 34000, opciones: ['S', 'M', 'L'], stock: 14 },
    { id: '2', nombre: 'Hoodie Oversize Wash', variante: 'Carbón', precio: 68000, opciones: ['M', 'L', 'XL'], stock: 8 },
    { id: '3', nombre: 'Cargo Pant Baggy', variante: 'Arena', precio: 74000, opciones: ['38', '40', '42'], stock: 6 },
  ],
  gastronomia: [
    { id: 'g1', nombre: 'Combo Burger Doble + Papas', variante: 'Salón / Mostrador', precio: 14500, opciones: ['Simple', 'Doble', 'XL'], stock: 25 },
    { id: 'g2', nombre: 'Café de Especialidad + Medialuna', variante: 'Turno Mañana', precio: 6800, opciones: ['Chico', 'Mediano', 'Grande'], stock: 40 },
    { id: 'g3', nombre: 'Pizza Masa Madre Especial', variante: 'Take Away', precio: 18900, opciones: ['6 por.', '8 por.', 'XL'], stock: 15 },
  ]
};

const FAQS = [
  {
    pregunta: '¿En qué se diferencia GEMI de otros sistemas tradicionales?',
    respuesta:
      'Los sistemas tradicionales suelen enfocarse solo en cobrar o llevar un stock básico, dejándote solo frente a menús complejos o tickets lentos. GEMI reúne en un mismo lugar el Punto de Venta, control de stock y sucursales, facturación ARCA, calendario operativo, inteligencia artificial propia (GEMI AI) y un acompañamiento humano 1 a 1 para configurar y hacer crecer tu negocio.'
  },
  {
    pregunta: '¿Sirve tanto para indumentaria como para gastronomía?',
    respuesta:
      'Sí. GEMI nace con una base sólida para locales de indumentaria (talles, colores, cambios, reservas y sucursales) y suma toda su estructura para gastronomía, con flujos adaptados por rubro, control de turnos de caja, stock, tareas del equipo y capacitaciones.'
  },
  {
    pregunta: '¿Cómo funciona el acompañamiento 1 a 1?',
    respuesta:
      'Desde que empezás, te acompañamos paso a paso para importar tu catálogo desde Excel, ordenar tus categorías y sucursales, dejar lista la facturación y configurar el sistema según cómo trabaja realmente tu equipo.'
  },
  {
    pregunta: '¿Qué pasa si se corta internet en el local?',
    respuesta:
      'GEMI cuenta con modo offline automático: podés seguir registrando ventas en el mostrador sin interrupciones y, apenas vuelve la conexión, la información se sincroniza de forma ordenada.'
  }
];

export const LandingView = () => {
  const { esClaro } = useTheme();
  const [planes, setPlanes] = useState<PlanLandingItem[]>(PLANES_DEFAULT);

  useEffect(() => {
    supabase
      .from('saas_planes')
      .select('*')
      .order('orden')
      .then(({ data }) => {
        if (data && data.length > 0) {
          const mapaDb = new Map(data.map((p: any) => [String(p.id), p]));
          const planGratisDefault = PLANES_DEFAULT[0];
          const gratisDb = mapaDb.get('gratis');

          const gratisItem: PlanLandingItem = gratisDb
            ? {
                id: 'gratis',
                nombre: gratisDb.nombre || planGratisDefault.nombre,
                precioRealMensual: Number(gratisDb.precio_mensual ?? 0),
                precioTachado: Number(gratisDb.precio_tachado ?? 0),
                instalacion: Number(gratisDb.instalacion ?? 0),
                primerMes: Number(gratisDb.primer_mes ?? 0),
                subtitulo: gratisDb.subtitulo ?? planGratisDefault.subtitulo,
                destacado: Boolean(gratisDb.destacado),
                esGratis: true,
                planTierDestino: 'gratis',
                items:
                  Array.isArray(gratisDb.items) && gratisDb.items.length > 0
                    ? gratisDb.items
                    : planGratisDefault.items
              }
            : planGratisDefault;

          const pagosDb = data
            .filter((p: any) => String(p.id) !== 'gratis')
            .map((dbP: any, idx: number) => {
              const def = PLANES_DEFAULT.find((d) => d.id === dbP.id);
              const real = Number(dbP.precio_mensual ?? def?.precioRealMensual ?? 0);
              return {
                id: String(dbP.id || def?.id || `plan-${idx + 1}`),
                nombre: dbP.nombre || def?.nombre || 'Plan',
                precioRealMensual: real,
                precioTachado: Number(dbP.precio_tachado ?? real * 2),
                instalacion: Number(dbP.instalacion ?? def?.instalacion ?? 0),
                primerMes: Number(dbP.primer_mes ?? def?.primerMes ?? 0),
                subtitulo: dbP.subtitulo ?? def?.subtitulo ?? '',
                destacado: Boolean(dbP.destacado),
                esGratis: real === 0,
                planTierDestino: dbP.plan_tier_destino || def?.planTierDestino || 'base',
                items: Array.isArray(dbP.items) && dbP.items.length > 0 ? dbP.items : def?.items || []
              };
            });

          const pagosFinales =
            pagosDb.length > 0 ? pagosDb : PLANES_DEFAULT.slice(1);

          setPlanes([gratisItem, ...pagosFinales]);
        }
      });
  }, []);

  const [rubroDemo, setRubroDemo] = useState<'indumentaria' | 'gastronomia'>('indumentaria');
  const [carritoDemo, setCarritoDemo] = useState<{ id: string; nombre: string; opcion: string; precio: number }[]>([
    { id: '1-M', nombre: 'Remera Boxy Heavy', opcion: 'M', precio: 34000 }
  ]);
  const [opcionesElegidas, setOpcionesElegidas] = useState<Record<string, string>>({
    '1': 'M',
    '2': 'L',
    '3': '40',
    'g1': 'Doble',
    'g2': 'Mediano',
    'g3': '8 por.'
  });
  const [ventaSimuladaOk, setVentaSimuladaOk] = useState(false);

  const [tabActiva, setTabActiva] = useState<'pos' | 'control' | 'multi' | 'agenda'>('pos');
  const [descuentoDemoIA, setDescuentoDemoIA] = useState<number>(20);
  const [faqAbierta, setFaqAbierta] = useState<number | null>(0);

  const [nombreContacto, setNombreContacto] = useState('');
  const [contactoCliente, setContactoCliente] = useState('');
  const [rubroContacto, setRubroContacto] = useState<'Indumentaria' | 'Gastronomía' | 'Otro'>('Indumentaria');
  const [planInteres, setPlanInteres] = useState<'Plan Gratis' | 'Plan Base' | 'Plan Premium + IA' | 'Plan Multisucursal' | 'A definir'>('Plan Premium + IA');
  const [mensajeContacto, setMensajeContacto] = useState('');
  const [enviandoContacto, setEnviandoContacto] = useState(false);
  const [enviadoContacto, setEnviadoContacto] = useState(false);
  const [errorContacto, setErrorContacto] = useState('');

  const catalogoDemoActual = ITEMS_DEMO_POR_RUBRO[rubroDemo];
  const telefonoLimpio = WHATSAPP_COMERCIAL.replace(/\D/g, '');

  const buildWhatsappUrl = (textoCustom?: string) => {
    const msg =
      textoCustom ||
      'Hola equipo de GEMI! Quiero aprovechar la promo del 50% OFF y conocer más sobre el sistema y el acompañamiento 1 a 1.';
    return telefonoLimpio ? `https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(msg)}` : '';
  };

  const whatsappLink = buildWhatsappUrl();

  const handleCambiarRubroDemo = (nuevoRubro: 'indumentaria' | 'gastronomia') => {
    setRubroDemo(nuevoRubro);
    const primera = ITEMS_DEMO_POR_RUBRO[nuevoRubro][0];
    const op = opcionesElegidas[primera.id] || primera.opciones[0];
    setCarritoDemo([{ id: `${primera.id}-${op}-init`, nombre: primera.nombre, opcion: op, precio: primera.precio }]);
    setVentaSimuladaOk(false);
  };

  const agregarAlCarritoDemo = (item: typeof ITEMS_DEMO_POR_RUBRO.indumentaria[0]) => {
    const opcion = opcionesElegidas[item.id] || item.opciones[0];
    setCarritoDemo((prev) => [
      ...prev,
      { id: `${item.id}-${opcion}-${Date.now()}`, nombre: item.nombre, opcion, precio: item.precio }
    ]);
    setVentaSimuladaOk(false);
  };

  const totalDemo = carritoDemo.reduce((acc, item) => acc + item.precio, 0);

  const precioBaseDemo = 68000;
  const costoBaseDemo = 29000;
  const precioPromoDemo = precioBaseDemo * (1 - descuentoDemoIA / 100);
  const margenDemo = Math.round(((precioPromoDemo - costoBaseDemo) / precioPromoDemo) * 100);

  const handleEnviarContacto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreContacto.trim() || !contactoCliente.trim()) {
      setErrorContacto('Completá tu nombre y un WhatsApp o email para poder responderte.');
      return;
    }

    setErrorContacto('');
    setEnviandoContacto(true);

    try {
      const { error } = await supabase.from('consultas_externas').insert({
        nombre: nombreContacto.trim(),
        contacto: contactoCliente.trim(),
        rubro: rubroContacto,
        plan_interes: planInteres,
        mensaje:
          mensajeContacto.trim() ||
          `Consulta desde la landing de GEMI (${planInteres} · Acompañamiento 1 a 1).`,
        origen: 'landing',
        estado: 'nueva'
      });

      if (error) {
        setErrorContacto('No se pudo registrar en este momento. Probá escribirnos directo por WhatsApp o email.');
      } else {
        setEnviadoContacto(true);
        setNombreContacto('');
        setContactoCliente('');
        setMensajeContacto('');
      }
    } catch {
      setErrorContacto('Error de conexión. Probá nuevamente o escribinos por WhatsApp.');
    } finally {
      setEnviandoContacto(false);
    }
  };

  const bgPage = esClaro ? 'bg-slate-50 text-slate-900' : 'bg-[#121212] text-zinc-100';
  const bgAlt = esClaro ? 'bg-slate-100/90 border-slate-200' : 'bg-[#181818] border-zinc-800/80';
  const bgCard = esClaro ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#1E1E1E] border-zinc-800';
  const bgInner = esClaro ? 'bg-slate-50 border-slate-200' : 'bg-[#121212] border-zinc-800';
  const textTitle = esClaro ? 'text-slate-900' : 'text-white';
  const textBody = esClaro ? 'text-slate-700' : 'text-zinc-300';
  const textMuted = esClaro ? 'text-slate-600' : 'text-zinc-400';
  const borderBase = esClaro ? 'border-slate-200' : 'border-zinc-800/80';

  return (
    <div className={`min-h-screen ${bgPage} flex flex-col justify-between selection:bg-[#FF4500] selection:text-white transition-colors duration-200`}>
      {MOSTRAR_DESCUENTO_50 && (
        <div className="sticky top-0 z-50 h-[34px] bg-[#FF4500] text-white text-[11px] sm:text-xs px-3 flex items-center justify-center gap-2 font-bold shadow-md">
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            PROMO APERTURA: <strong>50% OFF</strong> en tu arranque con GEMI + acompañamiento 1 a 1 incluido.
          </span>
          <a href="#planes" className="underline font-black hover:opacity-90 shrink-0">
            Ver planes
          </a>
        </div>
      )}

      <header
        className={`sticky ${
          MOSTRAR_DESCUENTO_50 ? 'top-[34px]' : 'top-0'
        } z-40 ${esClaro ? 'bg-white/95 border-slate-200' : 'bg-[#121212]/95 border-zinc-800/80'} backdrop-blur-md border-b transition-colors`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-3 cursor-pointer shrink-0"
          >
            <img
              src="/logo-gemi.jpeg"
              alt="GEMI Software"
              className="h-11 w-auto rounded-lg object-contain bg-[#1E1E1E]"
            />
          </Link>

          <nav className={`hidden xl:flex items-center gap-5 text-xs font-bold ${textMuted}`}>
            <a href="#interactivo" className={`hover:${textTitle} transition-colors`}>
              Probalo en Vivo
            </a>
            <a href="#gemi-ai" className={`hover:${textTitle} transition-colors`}>
              GEMI AI
            </a>
            <a href="#modo-offline" className={`hover:${textTitle} transition-colors`}>
              Modo Offline
            </a>
            <a href="#acompanamiento" className={`hover:${textTitle} transition-colors`}>
              1 a 1
            </a>
            <a href="#planes" className={`hover:${textTitle} transition-colors`}>
              Planes (50% OFF)
            </a>
            <a href="#nosotros" className={`hover:${textTitle} transition-colors`}>
              Conocenos
            </a>
            <a href="#contacto" className={`hover:${textTitle} transition-colors`}>
              Contactanos
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <BotonTema compacto />

            <Link
              to="/login"
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                esClaro
                  ? 'text-slate-800 hover:bg-slate-100 border-slate-300'
                  : 'text-zinc-300 hover:text-white hover:bg-[#1E1E1E] border-zinc-800'
              }`}
            >
              Iniciar sesión
            </Link>

            <a
              href="#planes"
              className="px-4 py-2 rounded-xl text-xs font-black bg-[#FF4500] hover:bg-[#ff571a] text-white transition-colors shadow-lg shadow-[#FF4500]/20"
            >
              Registrarse
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO SECTION INTERACTIVO */}
        <section className={`relative overflow-hidden pt-12 pb-16 md:pt-16 md:pb-24 px-4 sm:px-6 border-b ${borderBase}`}>
          <div className="absolute -top-24 right-1/4 w-96 h-96 bg-[#FF4500]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FF4500]/10 border border-[#FF4500]/30 text-[#FF4500] text-xs font-bold">
                <Headphones className="w-3.5 h-3.5" />
                Indumentaria y Gastronomía · IA + Acompañamiento 1 a 1
              </div>

              <h1 className={`text-3xl sm:text-5xl font-black tracking-tight ${textTitle} leading-[1.08]`}>
                Toda la gestión de tu negocio{' '}
                <span className="text-[#FF4500]">en un mismo lugar.</span>
              </h1>

              <p className={`text-base sm:text-lg ${textBody} font-medium leading-relaxed`}>
                Tu inteligencia artificial personalizada y un acompañamiento 1 a 1 único.
              </p>

              <p className={`text-xs sm:text-sm ${textMuted} leading-relaxed`}>
                Reducí la carga operativa con punto de venta ágil, control multi-sucursal, carga desde Excel, facturación ARCA, calendario operativo y campañas con <strong className={textTitle}>GEMI AI</strong>, pensado para locales de indumentaria y gastronomía.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <a
                  href="#planes"
                  className="px-7 py-4 rounded-xl bg-[#FF4500] hover:bg-[#ff571a] text-white font-black text-sm inline-flex items-center justify-center gap-2 transition-all shadow-xl shadow-[#FF4500]/25"
                >
                  Elegir plan y registrarme <ArrowRight className="w-4 h-4" />
                </a>

                {whatsappLink ? (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    className={`px-6 py-4 rounded-xl border font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                      esClaro
                        ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-900'
                        : 'bg-[#1E1E1E] hover:bg-zinc-800 border-zinc-700 text-white'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-500" /> Hablar 1 a 1 por WhatsApp
                  </a>
                ) : (
                  <a
                    href="#contacto"
                    className={`px-6 py-4 rounded-xl border font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                      esClaro
                        ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-900'
                        : 'bg-[#1E1E1E] hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                    }`}
                  >
                    Contactar al equipo
                  </a>
                )}
              </div>

              <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] ${textMuted} pt-1`}>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FF4500]" /> Configuración guiada 1 a 1
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FF4500]" /> Modo Offline sin cortes
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FF4500]" /> Indumentaria y Gastronomía
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className={`${bgCard} border rounded-3xl p-4 sm:p-5 shadow-2xl space-y-4`}>
                <div className={`flex flex-wrap items-center justify-between gap-2 border-b ${borderBase} pb-3`}>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FF4500]" />
                    <span className={`text-xs font-black tracking-wider ${textTitle} uppercase`}>
                      Mostrador en Vivo · GEMI POS
                    </span>
                  </div>

                  <div className={`inline-flex ${bgInner} p-0.5 rounded-lg border text-[10px] font-bold`}>
                    <button
                      type="button"
                      onClick={() => handleCambiarRubroDemo('indumentaria')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        rubroDemo === 'indumentaria'
                          ? 'bg-[#FF4500] text-white'
                          : `${textMuted} hover:${textTitle}`
                      }`}
                    >
                      Indumentaria
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCambiarRubroDemo('gastronomia')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        rubroDemo === 'gastronomia'
                          ? 'bg-[#FF4500] text-white'
                          : `${textMuted} hover:${textTitle}`
                      }`}
                    >
                      Gastronomía
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {catalogoDemoActual.map((item) => {
                    const opcionActual = opcionesElegidas[item.id] || item.opciones[0];
                    return (
                      <div
                        key={item.id}
                        className={`${bgInner} border hover:border-[#FF4500]/60 rounded-2xl p-3 flex flex-col justify-between gap-2.5 transition-all`}
                      >
                        <div>
                          <div className={`flex items-center justify-between text-[10px] ${textMuted}`}>
                            <span className="truncate">{item.variante}</span>
                            <span className="text-emerald-500 font-bold shrink-0">{item.stock} disp.</span>
                          </div>
                          <p className={`font-bold ${textTitle} text-xs mt-0.5 line-clamp-2`}>{item.nombre}</p>
                          <p className="font-mono font-black text-[#FF4500] text-sm mt-1">
                            ${item.precio.toLocaleString('es-AR')}
                          </p>
                        </div>

                        <div className="space-y-2">
                          <div className="flex gap-1">
                            {item.opciones.map((op) => (
                              <button
                                key={op}
                                type="button"
                                onClick={() => setOpcionesElegidas((prev) => ({ ...prev, [item.id]: op }))}
                                className={`flex-1 py-1 rounded text-[10px] font-bold cursor-pointer transition-colors truncate px-1 ${
                                  opcionActual === op
                                    ? esClaro
                                      ? 'bg-slate-900 text-white'
                                      : 'bg-white text-black'
                                    : esClaro
                                    ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                    : 'bg-zinc-900 text-zinc-400 hover:text-white'
                                }`}
                              >
                                {op}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => agregarAlCarritoDemo(item)}
                            className="w-full py-1.5 rounded-lg bg-[#FF4500]/15 hover:bg-[#FF4500] text-[#FF4500] hover:text-white font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Sumar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className={`${bgInner} border rounded-2xl p-3.5 space-y-3`}>
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-bold ${textBody} flex items-center gap-1.5`}>
                      <ShoppingCart className="w-3.5 h-3.5 text-[#FF4500]" />
                      Ticket Actual ({carritoDemo.length} {carritoDemo.length === 1 ? 'ítem' : 'ítems'})
                    </span>
                    {carritoDemo.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCarritoDemo([]);
                          setVentaSimuladaOk(false);
                        }}
                        className={`text-[11px] ${textMuted} hover:text-rose-500 flex items-center gap-1 cursor-pointer`}
                      >
                        <Trash2 className="w-3 h-3" /> Vaciar
                      </button>
                    )}
                  </div>

                  {carritoDemo.length === 0 ? (
                    <p className={`text-[11px] ${textMuted} py-3 text-center`}>
                      Tocá "Sumar" en cualquier opción de arriba para simular una venta.
                    </p>
                  ) : (
                    <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                      {carritoDemo.map((item) => (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between text-xs ${bgCard} border px-2.5 py-1.5 rounded-lg`}
                        >
                          <span className={`${textBody} font-medium truncate pr-2`}>
                            {item.nombre} <span className={textMuted}>({item.opcion})</span>
                          </span>
                          <span className={`font-mono font-bold ${textTitle} shrink-0`}>
                            ${item.precio.toLocaleString('es-AR')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className={`pt-2 border-t ${borderBase} flex items-center justify-between`}>
                    <div>
                      <span className={`text-[10px] ${textMuted} block uppercase font-bold`}>Total a Cobrar</span>
                      <span className={`text-lg font-mono font-black ${textTitle}`}>
                        ${totalDemo.toLocaleString('es-AR')}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={carritoDemo.length === 0}
                      onClick={() => setVentaSimuladaOk(true)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black font-black text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      {ventaSimuladaOk ? '¡Ticket Enviado!' : 'Cobrar y Emitir Ticket'}
                    </button>
                  </div>

                  {ventaSimuladaOk && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-[11px] flex items-center justify-between font-semibold">
                      <span>✓ Stock descontado, caja actualizada y ticket digital listo.</span>
                      <button
                        type="button"
                        onClick={() => setVentaSimuladaOk(false)}
                        className="font-bold underline ml-2 cursor-pointer"
                      >
                        OK
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MARCAS ALIADAS */}
        <section className={`py-10 px-4 sm:px-6 ${bgAlt} border-b`}>
          <div className="max-w-7xl mx-auto space-y-5 text-center">
            <p className={`text-[11px] uppercase tracking-widest font-black ${textMuted}`}>
              Marcas y comercios que confían en GEMI
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {MARCAS_ALIADAS.map((marca, i) => (
                <div
                  key={i}
                  className={`p-3.5 rounded-2xl border flex flex-col items-center justify-center text-center transition-all ${
                    marca.activa
                      ? `${bgCard} hover:border-[#FF4500]/50`
                      : `${bgInner} opacity-75 hover:opacity-100`
                  }`}
                >
                  <span className={`font-black text-xs tracking-wider ${textTitle}`}>{marca.nombre}</span>
                  <span className={`text-[10px] ${textMuted} mt-0.5`}>{marca.rubro}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECCIÓN INDEPENDIENTE: GEMI AI */}
        <section id="gemi-ai" className={`py-16 md:py-20 px-4 sm:px-6 border-b ${borderBase}`}>
          <div className={`max-w-6xl mx-auto ${bgCard} border rounded-3xl p-6 md:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center`}>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-[#FF4500]">
                <Sparkles className="w-4 h-4" /> Exclusivo de GEMI
              </div>
              <h2 className={`text-2xl sm:text-4xl font-black ${textTitle} leading-tight`}>
                GEMI AI: Tu inteligencia artificial comercial personalizada
              </h2>
              <p className={`text-xs sm:text-sm ${textMuted} leading-relaxed`}>
                A diferencia de los sistemas tradicionales que solo muestran números fríos, GEMI AI analiza tu inventario, detecta productos sin rotación y te arma promociones rentables, textos para redes y piezas gráficas listas para descargar.
              </p>
              <ul className={`space-y-2.5 text-xs ${textBody}`}>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Radar automático de oportunidades sobre tu stock real.
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Escudo de margen: calcula descuentos sin que pierdas ganancia.
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Flyers y textos con el logo y colores de tu marca en 1 clic.
                </li>
              </ul>
            </div>

            <div className={`${bgInner} border rounded-2xl p-5 space-y-4 text-xs`}>
              <div className="flex items-center justify-between">
                <span className={`font-bold ${textTitle}`}>Probá el Simulador de Margen GEMI AI</span>
                <span className="font-mono font-black text-base text-[#FF4500]">{descuentoDemoIA}% OFF</span>
              </div>

              <input
                type="range"
                min={5}
                max={55}
                step={5}
                value={descuentoDemoIA}
                onChange={(e) => setDescuentoDemoIA(Number(e.target.value))}
                className="w-full accent-[#FF4500] cursor-pointer"
              />

              <div className="grid grid-cols-3 gap-2.5">
                <div className={`${bgCard} border p-3 rounded-xl`}>
                  <span className={`${textMuted} block text-[10px]`}>Precio Lista</span>
                  <span className={`font-mono font-bold ${textTitle}`}>$68.000</span>
                </div>
                <div className={`${bgCard} border p-3 rounded-xl`}>
                  <span className={`${textMuted} block text-[10px]`}>Precio Promo</span>
                  <span className="font-mono font-bold text-[#FF4500]">
                    ${Math.round(precioPromoDemo).toLocaleString('es-AR')}
                  </span>
                </div>
                <div className={`${bgCard} border p-3 rounded-xl`}>
                  <span className={`${textMuted} block text-[10px]`}>Tu Margen</span>
                  <span className={`font-mono font-black ${margenDemo >= 25 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {margenDemo}%
                  </span>
                </div>
              </div>

              <div
                className={`p-3 rounded-xl border text-[11px] font-semibold ${
                  margenDemo >= 25
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-300'
                }`}
              >
                {margenDemo >= 25
                  ? '✓ Descuento seguro: mantiene tu margen mínimo saludable.'
                  : '⚠ Alerta GEMI AI: este descuento perfora tu piso de rentabilidad del 25%.'}
              </div>
            </div>
          </div>
        </section>

        {/* SECCIÓN INDEPENDIENTE: MODO OFFLINE */}
        <section id="modo-offline" className={`py-16 md:py-20 px-4 sm:px-6 ${bgAlt} border-b`}>
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-500">
                <WifiOff className="w-4 h-4" /> Continuidad operativa sin cortes
              </span>
              <h2 className={`text-2xl sm:text-4xl font-black ${textTitle} leading-tight`}>
                Modo Offline: si se corta internet, tu mostrador no frena.
              </h2>
              <p className={`text-xs sm:text-sm ${textBody} leading-relaxed`}>
                En plena hora pico o en un fin de semana fuerte, un corte de red no puede frenar tu caja. GEMI guarda las ventas en el dispositivo y las sincroniza de forma ordenada cuando vuelve la conexión.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                <div className={`${bgCard} border rounded-2xl p-4 space-y-1`}>
                  <p className={`font-black ${textTitle} flex items-center gap-1.5`}>
                    <WifiOff className="w-4 h-4 text-[#FF4500]" /> Ventas sin interrupciones
                  </p>
                  <p className={textMuted}>
                    Registrá operaciones en caja y mantené el ritmo de atención aunque caiga la red.
                  </p>
                </div>
                <div className={`${bgCard} border rounded-2xl p-4 space-y-1`}>
                  <p className={`font-black ${textTitle} flex items-center gap-1.5`}>
                    <RefreshCw className="w-4 h-4 text-emerald-500" /> Sincronización automática
                  </p>
                  <p className={textMuted}>
                    Al recuperar internet, los registros pendientes se actualizan sin perder datos.
                  </p>
                </div>
              </div>
            </div>

            <div className={`lg:col-span-5 ${bgCard} border rounded-3xl p-6 space-y-3 text-xs`}>
              <div className={`flex items-center justify-between border-b ${borderBase} pb-3`}>
                <span className={`font-black ${textTitle} uppercase tracking-wider`}>Estado del Mostrador</span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 font-bold text-[10px]">
                  Respaldo Activo
                </span>
              </div>
              <div className={`p-3.5 rounded-2xl ${bgInner} border space-y-1`}>
                <p className={`font-bold ${textTitle}`}>1. Venta cobrada sin señal</p>
                <p className={textMuted}>Se guarda localmente al instante para no demorar al cliente.</p>
              </div>
              <div className={`p-3.5 rounded-2xl ${bgInner} border space-y-1`}>
                <p className={`font-bold ${textTitle}`}>2. Vuelve la conexión</p>
                <p className={textMuted}>El sistema sincroniza la información automáticamente.</p>
              </div>
            </div>
          </div>
        </section>

        {/* CÓMO ARRANCÁS EN 3 PASOS */}
        <section id="como-arrancas" className={`py-14 px-4 sm:px-6 border-b ${borderBase}`}>
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-black uppercase tracking-widest text-[#FF4500] inline-flex items-center gap-1.5">
                <Rocket className="w-3.5 h-3.5" /> Puesta en marcha simple
              </span>
              <h2 className={`text-2xl sm:text-3xl font-black ${textTitle}`}>
                Cómo arrancás con GEMI sin perder tiempo
              </h2>
              <p className={`text-xs sm:text-sm ${textMuted}`}>
                Un proceso claro para que pases de planillas o sistemas lentos a operar ordenado en pocos días.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className={`${bgCard} border rounded-2xl p-5 space-y-2`}>
                <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-[#FF4500]/15 text-[#FF4500]">
                  PASO 01
                </span>
                <h3 className={`text-base font-black ${textTitle} pt-1`}>Elegís plan y rubro</h3>
                <p className={`${textMuted} leading-relaxed`}>
                  Definís el plan que mejor se adapta a tu local (Gratis, Base, Premium + IA o Multisucursal) y el rubro de operación.
                </p>
              </div>

              <div className={`${bgCard} border rounded-2xl p-5 space-y-2`}>
                <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-[#FF4500]/15 text-[#FF4500]">
                  PASO 02
                </span>
                <h3 className={`text-base font-black ${textTitle} pt-1`}>Configuramos 1 a 1</h3>
                <p className={`${textMuted} leading-relaxed`}>
                  Te acompañamos a cargar catálogo desde Excel, configurar cajas, sucursales, permisos y facturación ARCA.
                </p>
              </div>

              <div className={`${bgCard} border rounded-2xl p-5 space-y-2`}>
                <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-[#FF4500]/15 text-[#FF4500]">
                  PASO 03
                </span>
                <h3 className={`text-base font-black ${textTitle} pt-1`}>Vendés, medís y escalás</h3>
                <p className={`${textMuted} leading-relaxed`}>
                  Operás en el mostrador, organizás tareas del equipo, impulsás promos con GEMI AI y sumás sucursales.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* EXPLORADOR INTERACTIVO DE MÓDULOS */}
        <section id="interactivo" className="py-16 md:py-24 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-black uppercase tracking-widest text-[#FF4500]">
                Ecosistema Todo-en-Uno
              </span>
              <h2 className={`text-2xl sm:text-4xl font-black ${textTitle}`}>
                Todo lo que otros te venden por separado, acá está conectado
              </h2>
              <p className={`text-xs sm:text-sm ${textMuted}`}>
                Tocá cada módulo para ver cómo GEMI ordena cada área de tu negocio.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {[
                { id: 'pos', label: 'Punto de Venta & Stock', icon: Boxes },
                { id: 'control', label: 'Caja, ARCA & Permisos', icon: Lock },
                { id: 'multi', label: 'Multisucursal & Tienda Web', icon: Store },
                { id: 'agenda', label: 'Calendario & Tareas', icon: Calendar },
              ].map((tab) => {
                const Icon = tab.icon;
                const activa = tabActiva === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTabActiva(tab.id as any)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activa
                        ? 'bg-[#FF4500] text-white shadow-lg shadow-[#FF4500]/25'
                        : `${bgCard} border ${textMuted} hover:${textTitle}`
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className={`${bgCard} border rounded-3xl p-6 md:p-10`}>
              {tabActiva === 'pos' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                  <div className="space-y-4">
                    <h3 className={`text-2xl font-black ${textTitle}`}>
                      Cobrá en segundos, cargá desde Excel y controlá tu stock sin errores
                    </h3>
                    <p className={`text-xs sm:text-sm ${textMuted} leading-relaxed`}>
                      Olvidate de anotar ventas en cuadernos o buscar precios en planillas eternas. Importá tu catálogo desde Excel, gestioná talles y colores en indumentaria o insumos y turnos en gastronomía, y cobrá desde computadora, tablet o celular.
                    </p>
                    <ul className={`space-y-2.5 text-xs ${textBody}`}>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Matriz de talles, colores, variantes e importación masiva por planilla.
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Gestión integrada de señas, reservas, cambios y turnos de caja.
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Comprobante digital listo para compartir por WhatsApp.
                      </li>
                    </ul>
                  </div>
                  <div className={`${bgInner} border rounded-2xl p-5 space-y-3 text-xs`}>
                    <div className={`flex justify-between items-center border-b ${borderBase} pb-2`}>
                      <span className={`font-bold ${textTitle} flex items-center gap-1.5`}>
                        <FileSpreadsheet className="w-3.5 h-3.5 text-[#FF4500]" />
                        Stock & Variantes en Tiempo Real
                      </span>
                      <span className="text-[10px] text-emerald-500 font-bold">Sincronizado</span>
                    </div>
                    <div className="space-y-2">
                      {[
                        { prenda: 'Hoodie Oversize Wash · Carbón', s: 4, m: 7, l: 5, xl: 2 },
                        { prenda: 'Remera Boxy Heavy · Negro', s: 8, m: 12, l: 6, xl: 3 },
                        { prenda: 'Jean Baggy 90s · Azul', s: 2, m: 5, l: 4, xl: 1 },
                      ].map((fila, idx) => (
                        <div key={idx} className={`p-3 rounded-xl ${bgCard} border flex flex-col sm:flex-row sm:items-center justify-between gap-2`}>
                          <span className={`font-bold ${textBody}`}>{fila.prenda}</span>
                          <div className="flex gap-1.5 font-mono text-[11px]">
                            <span className={`px-2 py-0.5 rounded ${bgInner} border ${textBody}`}>S:{fila.s}</span>
                            <span className={`px-2 py-0.5 rounded ${bgInner} border ${textBody}`}>M:{fila.m}</span>
                            <span className={`px-2 py-0.5 rounded ${bgInner} border ${textBody}`}>L:{fila.l}</span>
                            <span className={`px-2 py-0.5 rounded ${bgInner} border text-[#FF4500] font-bold`}>XL:{fila.xl}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tabActiva === 'control' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                  <div className="space-y-4">
                    <h3 className={`text-2xl font-black ${textTitle}`}>
                      Delegá el mostrador con roles, permisos y control total
                    </h3>
                    <p className={`text-xs sm:text-sm ${textMuted} leading-relaxed`}>
                      Definí permisos claros por usuario, controlá cada apertura y cierre de caja, emití comprobantes electrónicos y registrá cada acción clave con trazabilidad.
                    </p>
                    <ul className={`space-y-2.5 text-xs ${textBody}`}>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Facturación Electrónica ARCA integrada con CAE y QR.
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Arqueo de caja ciego al cerrar cada turno.
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> PIN de autorización de administrador y control de accesos por rol.
                      </li>
                    </ul>
                  </div>
                  <div className={`${bgInner} border rounded-2xl p-5 space-y-2.5 text-xs`}>
                    <p className={`font-bold ${textTitle} border-b ${borderBase} pb-2`}>Bitácora de Auditoría en Vivo</p>
                    <div className={`p-3 rounded-xl ${bgCard} border`}>
                      <span className="text-[10px] font-black text-emerald-500 uppercase">Factura C Emitida · ARCA</span>
                      <p className={`${textBody} mt-0.5`}>Comprobante 0001-00000412 autorizado con CAE al instante.</p>
                    </div>
                    <div className={`p-3 rounded-xl ${bgCard} border`}>
                      <span className="text-[10px] font-black text-[#FF4500] uppercase">Control de Permisos</span>
                      <p className={`${textBody} mt-0.5`}>Costos y márgenes ocultos automáticamente para perfiles de vendedor.</p>
                    </div>
                  </div>
                </div>
              )}

              {tabActiva === 'multi' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                  <div className="space-y-4">
                    <h3 className={`text-2xl font-black ${textTitle}`}>
                      Conectá todos tus locales, depósitos y canales online
                    </h3>
                    <p className={`text-xs sm:text-sm ${textMuted} leading-relaxed`}>
                      Consultá desde el mostrador si un ítem está disponible en otra sucursal, enviá mercadería con remitos digitales y mantené tu tienda online / web sincronizada.
                    </p>
                    <ul className={`space-y-2.5 text-xs ${textBody}`}>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Stock por sucursal y traspasos entre locales con remito.
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Sincronización con tienda online / e-commerce para evitar cruces de stock.
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Ranking de ventas y rentabilidad comparada por tienda.
                      </li>
                    </ul>
                  </div>
                  <div className={`${bgInner} border rounded-2xl p-5 space-y-3 text-xs`}>
                    <p className={`font-bold ${textTitle} border-b ${borderBase} pb-2 flex items-center gap-1.5`}>
                      <Globe className="w-3.5 h-3.5 text-[#FF4500]" />
                      Sucursales & Canales Conectados
                    </p>
                    <div className={`p-3 rounded-xl ${bgCard} border flex justify-between items-center`}>
                      <span className={textTitle}>Sucursal Centro</span>
                      <span className="font-bold text-emerald-500">124 unidades · Caja Abierta</span>
                    </div>
                    <div className={`p-3 rounded-xl ${bgCard} border flex justify-between items-center`}>
                      <span className={textTitle}>Sucursal / Local Gastronómico</span>
                      <span className="font-bold text-[#FF4500]">Turno Activo · Stock al día</span>
                    </div>
                    <div className={`p-3 rounded-xl ${bgCard} border flex justify-between items-center`}>
                      <span className={textTitle}>Tienda Online / Web</span>
                      <span className={`font-bold ${textMuted}`}>Catálogo sincronizado</span>
                    </div>
                  </div>
                </div>
              )}

              {tabActiva === 'agenda' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                  <div className="space-y-4">
                    <h3 className={`text-2xl font-black ${textTitle}`}>
                      Calendario operativo, tareas del equipo y capacitaciones en un solo lugar
                    </h3>
                    <p className={`text-xs sm:text-sm ${textMuted} leading-relaxed`}>
                      Dejá de usar varias aplicaciones sueltas para organizar tu día. Asigná tareas a tu equipo, agendá vencimientos y pagos, y accedé a capacitaciones en video según tu rubro.
                    </p>
                    <ul className={`space-y-2.5 text-xs ${textBody}`}>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Checklist diario de tareas para apertura, turno y cierre.
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Calendario de vencimientos, pagos a proveedores y fechas clave.
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0" /> Capacitaciones por rubro (Indumentaria y Gastronomía) y campañas con GEMI AI.
                      </li>
                    </ul>
                  </div>
                  <div className={`${bgInner} border rounded-2xl p-5 space-y-2.5 text-xs`}>
                    <p className={`font-bold ${textTitle} border-b ${borderBase} pb-2 flex items-center gap-1.5`}>
                      <UtensilsCrossed className="w-3.5 h-3.5 text-[#FF4500]" />
                      Agenda Operativa del Día
                    </p>
                    <div className={`p-3 rounded-xl ${bgCard} border flex items-center justify-between`}>
                      <span className={textBody}>✓ Controlar ingreso de mercadería / insumos</span>
                      <span className="text-[10px] text-emerald-500 font-bold">Completado</span>
                    </div>
                    <div className={`p-3 rounded-xl ${bgCard} border flex items-center justify-between`}>
                      <span className={textBody}>• Vencimiento pago proveedor / servicio</span>
                      <span className="text-[10px] text-[#FF4500] font-bold">Hoy</span>
                    </div>
                    <div className={`p-3 rounded-xl ${bgCard} border flex items-center justify-between`}>
                      <span className={textBody}>• Capacitación del equipo y promo del finde</span>
                      <span className={`text-[10px] ${textMuted} font-bold`}>Programado</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* APARTADO DE PLANES (GRATIS PRIMERO A LA IZQUIERDA + PLANES PAGOS) */}
        <section id="planes" className={`py-16 md:py-24 px-4 sm:px-6 ${bgAlt} border-y`}>
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              {MOSTRAR_DESCUENTO_50 && (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FF4500]/15 border border-[#FF4500]/40 text-[#FF4500] text-xs font-black uppercase tracking-wider">
                  <Flame className="w-3.5 h-3.5" /> Probá Gratis (hasta 5 productos) o 50% OFF en planes pagos
                </div>
              )}
              <h2 className={`text-2xl sm:text-4xl font-black ${textTitle}`}>
                Planes pensados para crecer con vos
              </h2>
              <p className={`text-xs sm:text-sm ${textMuted}`}>
                Elegí un plan para comenzar tu registro: arrancá gratis hasta 5 productos o elegí tu plan con 50% OFF promocional.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {planes.map((plan) => {
                const esPlanGratisItem = Boolean(plan.esGratis) || plan.id === 'gratis' || plan.precioRealMensual === 0;
                const precioFinalMostrado = esPlanGratisItem
                  ? 0
                  : MOSTRAR_DESCUENTO_50
                  ? Math.round((plan.precioTachado || plan.precioRealMensual * 2) * 0.5)
                  : plan.precioRealMensual;

                const destinoQuery = plan.planTierDestino || plan.id;

                return (
                  <div
                    key={plan.id}
                    className={`rounded-3xl p-6 border flex flex-col justify-between space-y-6 transition-all ${
                      plan.destacado
                        ? `${bgCard} border-[#FF4500] shadow-xl shadow-[#FF4500]/15`
                        : `${bgCard} hover:border-[#FF4500]/40`
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className={`font-black text-lg ${textTitle}`}>{plan.nombre}</h3>
                        <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#FF4500]/15 text-[#FF4500] border border-[#FF4500]/30 shrink-0">
                          {esPlanGratisItem
                            ? 'Hasta 5 prod.'
                            : MOSTRAR_DESCUENTO_50
                            ? plan.destacado
                              ? 'Más elegido · 50% OFF'
                              : '50% OFF'
                            : 'Mensual'}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {!esPlanGratisItem && MOSTRAR_DESCUENTO_50 && plan.precioTachado > 0 && (
                          <span className={`text-xs font-mono line-through ${textMuted} block`}>
                            ${plan.precioTachado.toLocaleString('es-AR')}/mes
                          </span>
                        )}
                        <div className="flex items-baseline gap-1.5">
                          <span className={`text-3xl font-black ${textTitle} font-mono`}>
                            {esPlanGratisItem ? '$0' : `$${precioFinalMostrado.toLocaleString('es-AR')}`}
                          </span>
                          <span className={`text-xs ${textMuted}`}>
                            {esPlanGratisItem ? '· prueba (máx. 5 prod.)' : MOSTRAR_DESCUENTO_50 ? '/mes promo' : '/mes'}
                          </span>
                        </div>

                        <div className={`${bgInner} border rounded-xl p-2.5 mt-2 space-y-0.5 text-[11px]`}>
                          {esPlanGratisItem ? (
                            <>
                              <p className={textMuted}>
                                Catálogo: <strong className={textTitle}>Hasta 5 productos</strong>
                              </p>
                              <p className="text-emerald-500 font-bold">
                                Sin cargo inicial de prueba
                              </p>
                            </>
                          ) : (
                            <>
                              <p className={textMuted}>
                                Instalación: <strong className={textTitle}>${plan.instalacion.toLocaleString('es-AR')}</strong>
                              </p>
                              <p className="text-emerald-500 font-bold">
                                Primer mes: ${plan.primerMes.toLocaleString('es-AR')}
                              </p>
                            </>
                          )}
                        </div>
                      </div>

                      <p className={`text-xs ${textMuted} leading-relaxed`}>{plan.subtitulo}</p>

                      <ul className={`space-y-2.5 pt-3 border-t ${borderBase} text-xs ${textBody}`}>
                        {plan.items.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-[#FF4500] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      to={`/onboarding?plan=${encodeURIComponent(destinoQuery)}`}
                      className={`w-full py-3.5 rounded-xl font-black text-xs text-center uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${
                        plan.destacado
                          ? 'bg-[#FF4500] hover:bg-[#ff571a] text-white shadow-lg shadow-[#FF4500]/20'
                          : esClaro
                          ? 'bg-slate-900 hover:bg-slate-800 text-white'
                          : 'bg-zinc-800 hover:bg-zinc-700 text-white'
                      }`}
                    >
                      {esPlanGratisItem ? 'Elegir Plan Gratis' : `Elegir ${plan.nombre}`} <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ACOMPAÑAMIENTO 1 A 1 */}
        <section id="acompanamiento" className={`py-16 px-4 sm:px-6 border-b ${borderBase}`}>
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#FF4500]">
                <Headphones className="w-4 h-4" /> Nuestro compromiso real
              </span>
              <h2 className={`text-2xl sm:text-4xl font-black ${textTitle} leading-tight`}>
                Un acompañamiento 1 a 1 único. Nunca te dejamos solo.
              </h2>
              <p className={`text-xs sm:text-sm ${textBody} leading-relaxed`}>
                Sabemos lo frustrante que es contratar un software y que te manden a leer manuales o hablar con un bot. En <strong>GEMI</strong> trabajamos mano a mano con vos desde el primer minuto, tanto en indumentaria como en gastronomía.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className={`${bgCard} border p-4 rounded-2xl`}>
                  <span className="text-lg font-black text-[#FF4500]">01</span>
                  <h4 className={`font-bold ${textTitle} text-xs mt-1`}>Migración Asistida</h4>
                  <p className={`text-[11px] ${textMuted} mt-1`}>
                    Te ayudamos a importar tu catálogo, stock y precios sin perder tiempo.
                  </p>
                </div>
                <div className={`${bgCard} border p-4 rounded-2xl`}>
                  <span className="text-lg font-black text-[#FF4500]">02</span>
                  <h4 className={`font-bold ${textTitle} text-xs mt-1`}>Puesta a Punto</h4>
                  <p className={`text-[11px] ${textMuted} mt-1`}>
                    Configuramos tus sucursales, roles, rubro y facturación ARCA junto a vos.
                  </p>
                </div>
                <div className={`${bgCard} border p-4 rounded-2xl`}>
                  <span className="text-lg font-black text-[#FF4500]">03</span>
                  <h4 className={`font-bold ${textTitle} text-xs mt-1`}>Soporte Directo</h4>
                  <p className={`text-[11px] ${textMuted} mt-1`}>
                    Contacto humano directo para resolver dudas y acompañar el crecimiento del local.
                  </p>
                </div>
              </div>
            </div>

            <div className={`lg:col-span-5 ${bgCard} border border-[#FF4500]/40 rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl`}>
              <div className="flex items-center gap-3">
                <img src="/logo-gemi.jpeg" alt="GEMI" className="h-10 w-auto rounded-lg" />
                <div>
                  <p className={`font-black ${textTitle} text-sm`}>Tu Guía Personalizada</p>
                  <p className="text-[11px] text-[#FF4500] font-bold">Incluida en todos los planes</p>
                </div>
              </div>
              <p className={`text-xs ${textBody} leading-relaxed`}>
                "Toda la gestión de tu negocio en un mismo lugar. Tu inteligencia artificial personalizada y un acompañamiento 1 a 1 único."
              </p>
              <a
                href="#planes"
                className="w-full py-3.5 rounded-xl bg-[#FF4500] hover:bg-[#ff571a] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                Elegir plan y registrarme <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>

        {/* SECCIÓN CONOCENOS */}
        <section id="nosotros" className={`py-16 md:py-20 px-4 sm:px-6 ${bgAlt} border-b`}>
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-black uppercase tracking-widest text-[#FF4500] inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Quiénes estamos detrás
              </span>
              <h2 className={`text-2xl sm:text-4xl font-black ${textTitle}`}>
                Conocenos
              </h2>
              <p className={`text-xs sm:text-sm ${textMuted}`}>
                Ignacio, Juan Martín y Giuliano: un equipo cercano que construye GEMI desde la operación real del comercio y acompaña a cada local.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {EQUIPO_GEMI.map((miembro) => (
                <div
                  key={miembro.nombre}
                  className={`${bgCard} border rounded-3xl p-6 space-y-4 hover:border-[#FF4500]/40 transition-colors`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#FF4500]/15 border border-[#FF4500]/30 flex items-center justify-center font-black text-sm text-[#FF4500] shrink-0">
                      {miembro.iniciales}
                    </div>
                    <div>
                      <h3 className={`font-black ${textTitle} text-base`}>{miembro.nombre}</h3>
                      <p className="text-[11px] font-bold text-[#FF4500]">{miembro.rol}</p>
                    </div>
                  </div>
                  <p className={`text-xs ${textMuted} leading-relaxed`}>{miembro.bio}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TABLA COMPARATIVA */}
        <section id="comparativa" className="py-16 md:py-24 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h2 className={`text-2xl sm:text-3xl font-black ${textTitle}`}>
                ¿Por qué elegir GEMI frente a los sistemas tradicionales?
              </h2>
              <p className={`text-xs sm:text-sm ${textMuted}`}>
                Compará lo que obtenés en un solo lugar sin pagar módulos extra ni sufrir soporte lento.
              </p>
            </div>

            <div className={`${bgCard} border rounded-3xl overflow-hidden text-xs`}>
              <div className={`grid grid-cols-12 ${bgInner} border-b p-4 font-black`}>
                <div className={`col-span-6 ${textMuted}`}>Característica</div>
                <div className={`col-span-3 text-center ${textMuted}`}>Sistemas Tradicionales</div>
                <div className="col-span-3 text-center text-[#FF4500]">GEMI Software</div>
              </div>

              {[
                { feat: 'Punto de Venta + Control de Stock, Sucursales y Excel', trad: true, gemi: true },
                { feat: 'Facturación Electrónica ARCA + Tickets WhatsApp', trad: true, gemi: true },
                { feat: 'Modo Offline con respaldo y sincronización', trad: false, gemi: true },
                { feat: 'Calendario Operativo, Tareas del Equipo y Rubros', trad: false, gemi: true },
                { feat: 'Inteligencia Artificial propia (GEMI AI) para campañas', trad: false, gemi: true },
                { feat: 'Acompañamiento humano 1 a 1 en configuración', trad: false, gemi: true },
              ].map((row, idx) => (
                <div
                  key={idx}
                  className={`grid grid-cols-12 items-center p-4 border-b ${borderBase} last:border-b-0`}
                >
                  <div className={`col-span-6 font-semibold ${textBody}`}>{row.feat}</div>
                  <div className="col-span-3 flex justify-center">
                    {row.trad ? (
                      <Check className={`w-4 h-4 ${textMuted}`} />
                    ) : (
                      <X className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  <div className="col-span-3 flex justify-center">
                    <span className="w-6 h-6 rounded-full bg-[#FF4500]/15 text-[#FF4500] flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PREGUNTAS FRECUENTES */}
        <section className={`py-12 px-4 sm:px-6 ${bgAlt} border-t`}>
          <div className="max-w-3xl mx-auto space-y-6">
            <h2 className={`text-xl sm:text-2xl font-black ${textTitle} text-center`}>
              Preguntas Frecuentes
            </h2>

            <div className="space-y-2.5">
              {FAQS.map((faq, idx) => {
                const abierta = faqAbierta === idx;
                return (
                  <div
                    key={idx}
                    className={`${bgCard} border rounded-2xl overflow-hidden`}
                  >
                    <button
                      type="button"
                      onClick={() => setFaqAbierta(abierta ? null : idx)}
                      className={`w-full p-4 text-left flex items-center justify-between gap-4 text-xs sm:text-sm font-bold ${textTitle} cursor-pointer`}
                    >
                      <span>{faq.pregunta}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#FF4500] shrink-0 transition-transform ${
                          abierta ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {abierta && (
                      <div className={`px-4 pb-4 text-xs ${textMuted} leading-relaxed border-t ${borderBase} pt-3`}>
                        {faq.respuesta}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CONTACTANOS -> GUARDA EN CONSULTAS EXTERNAS DE SUPERADMIN */}
        <section id="contacto" className={`py-16 px-4 sm:px-6 border-t ${borderBase}`}>
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2">
                <span className="text-xs font-black uppercase tracking-widest text-[#FF4500]">
                  Contactanos
                </span>
                <h2 className={`text-2xl sm:text-3xl font-black ${textTitle}`}>
                  Hablemos sobre tu local
                </h2>
                <p className={`text-xs sm:text-sm ${textMuted} leading-relaxed`}>
                  Dejanos tu consulta acá y nuestro equipo (Ignacio, Juan Martín o Giuliano) se comunica directo con vos para coordinar una demo o activar el 50% OFF.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <a
                  href={whatsappLink || '#contacto'}
                  target={whatsappLink ? '_blank' : undefined}
                  rel={whatsappLink ? 'noreferrer' : undefined}
                  className={`${bgCard} border hover:border-emerald-500/50 rounded-2xl p-4 flex items-center gap-3 transition-colors`}
                >
                  <MessageCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                  <div className="min-w-0">
                    <p className={`font-black ${textTitle}`}>WhatsApp</p>
                    <p className={`text-[11px] ${textMuted} truncate`}>
                      {WHATSAPP_COMERCIAL || 'Consultar por WhatsApp'}
                    </p>
                  </div>
                </a>

                <a
                  href={`mailto:${EMAIL_CONTACTO}`}
                  className={`${bgCard} border hover:border-[#FF4500]/50 rounded-2xl p-4 flex items-center gap-3 transition-colors`}
                >
                  <Mail className="w-5 h-5 text-[#FF4500] shrink-0" />
                  <div className="min-w-0">
                    <p className={`font-black ${textTitle}`}>Email</p>
                    <p className={`text-[11px] ${textMuted} truncate`}>{EMAIL_CONTACTO}</p>
                  </div>
                </a>

                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noreferrer"
                  className={`${bgCard} border hover:border-[#FF4500]/50 rounded-2xl p-4 flex items-center gap-3 transition-colors`}
                >
                  <Share2 className="w-5 h-5 text-pink-500 shrink-0" />
                  <div className="min-w-0">
                    <p className={`font-black ${textTitle} flex items-center gap-1`}>
                      Instagram <ExternalLink className={`w-3 h-3 ${textMuted}`} />
                    </p>
                    <p className={`text-[11px] ${textMuted} truncate`}>@gemisoftware</p>
                  </div>
                </a>

                <a
                  href={FACEBOOK_URL}
                  target="_blank"
                  rel="noreferrer"
                  className={`${bgCard} border hover:border-sky-500/50 rounded-2xl p-4 flex items-center gap-3 transition-colors`}
                >
                  <Globe className="w-5 h-5 text-sky-500 shrink-0" />
                  <div className="min-w-0">
                    <p className={`font-black ${textTitle} flex items-center gap-1`}>
                      Facebook <ExternalLink className={`w-3 h-3 ${textMuted}`} />
                    </p>
                    <p className={`text-[11px] ${textMuted} truncate`}>GEMI Software</p>
                  </div>
                </a>
              </div>
            </div>

            <form
              onSubmit={handleEnviarContacto}
              className={`lg:col-span-7 ${bgCard} border rounded-3xl p-6 sm:p-8 space-y-4 text-xs`}
            >
              <h3 className={`font-black text-base ${textTitle}`}>Mandanos un mensaje rápido</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block font-bold ${textMuted} mb-1`}>Tu nombre o marca *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Lucas / Local Centro"
                    value={nombreContacto}
                    onChange={(e) => {
                      setNombreContacto(e.target.value);
                      setEnviadoContacto(false);
                    }}
                    className={`w-full ${bgInner} border rounded-xl px-3.5 py-2.5 ${textTitle} focus:outline-none focus:border-[#FF4500]`}
                  />
                </div>

                <div>
                  <label className={`block font-bold ${textMuted} mb-1`}>WhatsApp o Email para responderte *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. 261 555-1234 o tu@mail.com"
                    value={contactoCliente}
                    onChange={(e) => {
                      setContactoCliente(e.target.value);
                      setEnviadoContacto(false);
                    }}
                    className={`w-full ${bgInner} border rounded-xl px-3.5 py-2.5 ${textTitle} focus:outline-none focus:border-[#FF4500]`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block font-bold ${textMuted} mb-1`}>Tipo de local / rubro</label>
                  <select
                    value={rubroContacto}
                    onChange={(e) => setRubroContacto(e.target.value as any)}
                    className={`w-full ${bgInner} border rounded-xl px-3.5 py-2.5 ${textTitle} focus:outline-none focus:border-[#FF4500]`}
                  >
                    <option value="Indumentaria">Indumentaria</option>
                    <option value="Gastronomía">Gastronomía</option>
                    <option value="Otro">Otro comercio</option>
                  </select>
                </div>

                <div>
                  <label className={`block font-bold ${textMuted} mb-1`}>Plan de interés</label>
                  <select
                    value={planInteres}
                    onChange={(e) => setPlanInteres(e.target.value as any)}
                    className={`w-full ${bgInner} border rounded-xl px-3.5 py-2.5 ${textTitle} focus:outline-none focus:border-[#FF4500]`}
                  >
                    <option value="Plan Gratis">Plan Gratis (Hasta 5 productos)</option>
                    <option value="Plan Base">Plan Base ($55.000/mes · Inst. $40.000 · 1° mes $90.000)</option>
                    <option value="Plan Premium + IA">Plan Premium + IA ($110.000/mes · Inst. $55.000 · 1° mes $165.000)</option>
                    <option value="Plan Multisucursal">Plan Multisucursal ($170.000/mes · Inst. $70.000 · 1° mes $240.000)</option>
                    <option value="A definir">Quiero que me asesoren</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={`block font-bold ${textMuted} mb-1`}>¿En qué te podemos ayudar?</label>
                <textarea
                  rows={3}
                  placeholder="Contanos cuántas sucursales tenés, si querés el plan gratis o el 50% OFF o qué necesitás ordenar..."
                  value={mensajeContacto}
                  onChange={(e) => {
                    setMensajeContacto(e.target.value);
                    setEnviadoContacto(false);
                  }}
                  className={`w-full ${bgInner} border rounded-xl p-3.5 ${textTitle} focus:outline-none focus:border-[#FF4500]`}
                />
              </div>

              {errorContacto && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-semibold">
                  {errorContacto}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {enviadoContacto ? (
                  <span className="text-emerald-500 font-bold">
                    ✓ ¡Consulta recibida! Nuestro equipo la recibió y se va a contactar con vos a la brevedad.
                  </span>
                ) : (
                  <span className={textMuted}>
                    Respuesta directa y acompañamiento 1 a 1.
                  </span>
                )}

                <button
                  type="submit"
                  disabled={enviandoContacto}
                  className="px-6 py-3 rounded-xl bg-[#FF4500] hover:bg-[#ff571a] disabled:opacity-50 text-white font-black uppercase tracking-wider cursor-pointer inline-flex items-center gap-2 transition-colors"
                >
                  {enviandoContacto ? 'Enviando...' : 'Enviar consulta'} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className={`border-t ${borderBase} py-8 px-4 sm:px-6 text-xs ${textMuted}`}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="cursor-pointer"
            >
              <img src="/logo-gemi.jpeg" alt="GEMI Software" className="h-8 w-auto rounded" />
            </Link>
            <span className="hidden md:inline">
              · Toda la gestión de tu negocio en un mismo lugar.
            </span>
          </div>

          <div className="flex items-center gap-5">
            <Link to="/terminos" className={`hover:${textTitle} transition-colors`}>
              Términos y Condiciones
            </Link>
            <Link to="/privacidad" className={`hover:${textTitle} transition-colors`}>
              Política de Privacidad
            </Link>
            <Link to="/login" className={`hover:${textTitle} transition-colors`}>
              Acceso Clientes
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};