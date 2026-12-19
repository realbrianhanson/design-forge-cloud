import { useLanguage } from '@/hooks/useLanguage';

export function LanguageToggle() {
  const { language, toggleLanguage } = useLanguage();
  return (
    <button onClick={toggleLanguage} type="button" className="flex h-10 items-center gap-1.5 font-bold text-xs text-muted-foreground hover:text-accent"
      aria-label={language === 'en' ? 'Cambiar a español' : 'Switch to English'}>
      <span className={language === 'en' ? 'text-accent' : ''}>EN</span>
      <span aria-hidden className="font-normal text-slate-400">/</span>
      <span className={language === 'es' ? 'text-accent' : ''}>ES</span>
    </button>
  );
}
