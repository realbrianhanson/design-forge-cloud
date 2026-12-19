import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminData';

export const Route = createFileRoute('/admin/data/')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
