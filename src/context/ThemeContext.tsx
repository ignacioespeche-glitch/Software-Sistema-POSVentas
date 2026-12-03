import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

export type GemiThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'gemi_tema_visual';

interface ThemeContextType {
  tema: GemiThemeMode;
  esClaro: boolean;
  setTema: (nuevoTema: GemiThemeMode) => void;
  toggleTema: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function leerTemaInicial(): GemiThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const guardado = localStorage.getItem(THEME_STORAGE_KEY);
    if (guardado === 'light' || guardado === 'dark') {
      return guardado;
    }
  } catch {
    // Ignorar error de acceso a storage
  }
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark';
}

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [tema, setTemaState] = useState<GemiThemeMode>(() => leerTemaInicial());

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', tema);
    root.classList.toggle('dark', tema === 'dark');
    root.classList.toggle('light', tema === 'light');

    try {
      localStorage.setItem(THEME_STORAGE_KEY, tema);
    } catch {
      // Ignorar error de acceso a storage
    }
  }, [tema]);

  const setTema = (nuevoTema: GemiThemeMode) => {
    setTemaState(nuevoTema);
  };

  const toggleTema = () => {
    setTemaState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ tema, esClaro: tema === 'light', setTema, toggleTema }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme debe usarse dentro de un ThemeProvider');
  }
  return ctx;
};