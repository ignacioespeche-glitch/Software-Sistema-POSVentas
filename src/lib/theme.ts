export type GemiThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'gemi_tema_visual';

export function getPreferenciaSistema(): GemiThemeMode {
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark';
}

export function getTemaActual(): GemiThemeMode {
  try {
    const guardado = localStorage.getItem(THEME_STORAGE_KEY);
    if (guardado === 'light' || guardado === 'dark') {
      return guardado;
    }
  } catch {
    // Ignorar errores de storage
  }
  return getPreferenciaSistema();
}

export function aplicarTema(tema: GemiThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', tema);
  root.classList.toggle('dark', tema === 'dark');
  root.classList.toggle('light', tema === 'light');

  try {
    localStorage.setItem(THEME_STORAGE_KEY, tema);
  } catch {
    // Ignorar errores de storage
  }
}