import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface BotonTemaProps {
  compacto?: boolean;
  className?: string;
}

export const BotonTema = ({ compacto = false, className = '' }: BotonTemaProps) => {
  const { esClaro, toggleTema } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTema}
      title={esClaro ? 'Cambiar a modo noche' : 'Cambiar a modo claro'}
      aria-label={esClaro ? 'Cambiar a modo noche' : 'Cambiar a modo claro'}
      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
        esClaro
          ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
          : 'bg-[#1E1E1E] hover:bg-zinc-800 text-zinc-200 border-zinc-700'
      } ${className}`}
    >
      {esClaro ? (
        <>
          <Moon className="w-3.5 h-3.5 text-slate-700 shrink-0" />
          <span className={compacto ? 'hidden sm:inline' : ''}>Modo noche</span>
        </>
      ) : (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className={compacto ? 'hidden sm:inline' : ''}>Modo claro</span>
        </>
      )}
    </button>
  );
};