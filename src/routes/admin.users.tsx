import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminUsers';

export const Route = createFileRoute('/admin/users')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
