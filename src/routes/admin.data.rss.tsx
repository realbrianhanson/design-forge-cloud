import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminRssSources';

export const Route = createFileRoute('/admin/data/rss')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
