import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { SuscripcionGuard } from './components/SuscripcionGuard';
import { BurbujaSuperAdmin } from './components/BurbujaSuperAdmin';
import { AnuncioGlobalBanner } from './components/AnuncioGlobalBanner';
import { ChecklistOnboarding } from './components/ChecklistOnboarding';
import { CajaTurnosView } from './views/CajaTurnosView';
import { CatalogoStockView } from './views/CatalogoStockView';
import { PosView } from './views/PosView';
import { TraspasosView } from './views/TraspasosView';
import { AdminView } from './views/AdminView';
import { CambiosDevolucionesView } from './views/CambiosDevolucionesView';
import { ReservasView } from './views/ReservasView';
import { LoginView } from './views/LoginView';
import { TicketPublicoView } from './views/TicketPublicoView';
import { OnboardingView } from './views/OnboardingView';
import { TareasView } from './views/TareasView';
import { CalendarioView } from './views/CalendarioView';
import { SuperAdminView } from './views/SuperAdminView';
import { LandingView } from './views/LandingView';
import { LegalesView } from './views/LegalesView';
import { TravisStudioView } from './views/TravisStudioView';
import { ConectarTiendanubeView } from './views/ConectarTiendanubeView';
import { CursosView } from './views/CursosView';

const RutaProtegida = ({
  children,
  soloAdmin = false,
  permitirEncargado = false,
}: {
  children: React.ReactNode;
  soloAdmin?: boolean;
  permitirEncargado?: boolean;
}) => {
  const { perfil, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs">
        Verificando credenciales del sistema...
      </div>
    );
  }

  if (!perfil || !perfil.activo) {
    return <Navigate to="/login" replace />;
  }

  const esSuperadmin = Boolean((perfil as any)?.es_superadmin);
  const tienePermisoAdmin = perfil.rol === 'admin' || esSuperadmin;
  const tienePermisoEncargado = permitirEncargado && perfil.rol === 'encargado';

  if (soloAdmin && !tienePermisoAdmin && !tienePermisoEncargado) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const RutaSuperAdmin = ({ children }: { children: React.ReactNode }) => {
  const { perfil, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs">
        Validando acceso de fundador...
      </div>
    );
  }

  if (!Boolean((perfil as any)?.es_superadmin)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const InicioInteligente = () => {
  const { perfil, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs">
        Cargando GEMI...
      </div>
    );
  }

  if (perfil && perfil.activo) {
    return <PosView />;
  }

  return <LandingView />;
};

const ContenedorPrincipal = () => {
  const { perfil, loading } = useAuth();
  const location = useLocation();

  const esRutaSinNavbar =
    location.pathname === '/login' ||
    location.pathname === '/onboarding' ||
    location.pathname === '/registro' ||
    location.pathname === '/terminos' ||
    location.pathname === '/privacidad' ||
    location.pathname === '/superadmin' ||
    location.pathname === '/conectar-tiendanube' ||
    location.pathname.startsWith('/ticket/') ||
    (location.pathname === '/' && (!perfil || !perfil.activo));

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs">
        Cargando GEMI...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-sky-500 selection:text-white transition-colors duration-200">
      <SuscripcionGuard>
        {!esRutaSinNavbar && perfil && perfil.activo && (
          <>
            <AnuncioGlobalBanner />
            <Navbar />
            <ChecklistOnboarding />
          </>
        )}

        <Routes>
          <Route path="/login" element={<LoginView />} />
          <Route path="/onboarding" element={<OnboardingView />} />
          <Route path="/registro" element={<OnboardingView />} />
          <Route path="/terminos" element={<LegalesView tipo="terminos" />} />
          <Route path="/privacidad" element={<LegalesView tipo="privacidad" />} />
          <Route path="/ticket/:id" element={<TicketPublicoView />} />
          <Route path="/conectar-tiendanube" element={<ConectarTiendanubeView />} />

          <Route
            path="/superadmin"
            element={
              <RutaSuperAdmin>
                <SuperAdminView />
              </RutaSuperAdmin>
            }
          />

          <Route path="/" element={<InicioInteligente />} />

          <Route
            path="/caja"
            element={
              <RutaProtegida>
                <CajaTurnosView />
              </RutaProtegida>
            }
          />
          <Route
            path="/reservas"
            element={
              <RutaProtegida>
                <ReservasView />
              </RutaProtegida>
            }
          />
          <Route
            path="/cambios"
            element={
              <RutaProtegida>
                <CambiosDevolucionesView />
              </RutaProtegida>
            }
          />
          <Route
            path="/catalogo"
            element={
              <RutaProtegida>
                <CatalogoStockView />
              </RutaProtegida>
            }
          />
          <Route
            path="/traspasos"
            element={
              <RutaProtegida>
                <TraspasosView />
              </RutaProtegida>
            }
          />
          <Route
            path="/tareas"
            element={
              <RutaProtegida>
                <TareasView />
              </RutaProtegida>
            }
          />
          <Route
            path="/calendario"
            element={
              <RutaProtegida>
                <CalendarioView />
              </RutaProtegida>
            }
          />
          <Route
            path="/cursos"
            element={
              <RutaProtegida>
                <CursosView />
              </RutaProtegida>
            }
          />
          <Route
            path="/gemi-ai"
            element={
              <RutaProtegida soloAdmin={true}>
                <TravisStudioView />
              </RutaProtegida>
            }
          />
          <Route path="/travis" element={<Navigate to="/gemi-ai" replace />} />
          <Route
            path="/admin"
            element={
              <RutaProtegida soloAdmin={true} permitirEncargado={true}>
                <AdminView />
              </RutaProtegida>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SuscripcionGuard>

      <BurbujaSuperAdmin />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <ContenedorPrincipal />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}