import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminApiKeys';

export const Route = createFileRoute('/admin/data/api-keys')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
