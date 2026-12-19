import { Link } from '@/lib/navigation';
import { ArrowRight } from 'lucide-react';

export function SectionHeader({ title, viewAllLink, viewAllText, children }: {
  title: string; viewAllLink?: string; viewAllText?: string; children?: React.ReactNode;
}) {
  return <div className="mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
    <h2 className="flex items-center gap-3 font-editorial text-[26px] font-bold leading-tight tracking-tight sm:text-[32px]">
      <span aria-hidden className="h-[.88em] w-1 rounded-sm bg-accent" />{title}
    </h2>
    <div className="flex items-center gap-5">
      {viewAllLink && <Link to={viewAllLink} className="inline-flex items-center gap-2 text-sm font-bold text-accent hover:underline">
        {viewAllText} <ArrowRight size={16}/>
      </Link>}
      {children}
    </div>
  </div>;
}
