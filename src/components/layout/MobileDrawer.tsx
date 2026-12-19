import { Link } from '@/lib/navigation';
import { ChevronRight, LogOut, Search } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSearchModal } from '@/hooks/useSearchModal';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { LanguageToggle } from './LanguageToggle';
import { Wordmark } from './Wordmark';
import { useSections } from './useSections';

export function MobileDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { user, signOut } = useAuth();
  const { openSearch } = useSearchModal();
  const { t, news, city, community, es } = useSections();
  return (
    <Sheet open={isOpen} onOpenChange={open => !open && onClose()}>
      <SheetContent side="left" className="w-[90vw] overflow-y-auto px-6 pb-12 pt-5">
        <SheetTitle><Link to="/" onClick={onClose}><Wordmark className="text-[36px]" /></Link></SheetTitle>
        <SheetDescription className="sr-only">{es ? 'Explora 904News' : 'Browse 904News'}</SheetDescription>
        <div className="flex items-center justify-between gap-3 border-b py-3">
          <button className="flex h-11 items-center gap-2 font-semibold hover:text-accent" onClick={() => { onClose(); openSearch(); }}>
            <Search size={18} />{t.common.search}
          </button>
          <LanguageToggle />
        </div>
        <div className="flex gap-4 border-b py-4 text-sm font-bold">
          {user ? <>
            <Link to="/profile" onClick={onClose}>{t.nav.profile}</Link>
            <button className="flex items-center gap-1 text-accent" onClick={() => { void signOut(); onClose(); }}>
              <LogOut size={16}/>{t.nav.signOut}
            </button>
          </> : <>
            <Link to="/auth/signin" onClick={onClose}>{t.nav.signIn}</Link>
            <Link to="/auth/signup" className="text-accent" onClick={onClose}>{t.nav.signUp}</Link>
          </>}
        </div>
        {[community, news, city].map(group => (
          <nav key={group[0].href} className="border-b py-2">
            {group.map(({ href, label }) => (
              <Link key={href} to={href} onClick={onClose} className="flex min-h-11 items-center justify-between font-semibold hover:text-accent">
                {label}<ChevronRight className="text-muted-foreground" size={16}/>
              </Link>
            ))}
          </nav>
        ))}
      </SheetContent>
    </Sheet>
  );
}
