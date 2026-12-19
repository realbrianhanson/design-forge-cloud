import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminArticles';

export const Route = createFileRoute('/admin/articles')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
