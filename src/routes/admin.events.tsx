import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminEvents';

export const Route = createFileRoute('/admin/events')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
