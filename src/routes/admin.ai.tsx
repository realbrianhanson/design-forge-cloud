import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminAI';

export const Route = createFileRoute('/admin/ai')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
