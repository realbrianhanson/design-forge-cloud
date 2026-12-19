import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminLogs';

export const Route = createFileRoute('/admin/data/logs')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
