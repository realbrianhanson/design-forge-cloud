import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminDashboard';

export const Route = createFileRoute('/admin/')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
