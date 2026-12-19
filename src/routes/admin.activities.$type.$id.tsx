import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminActivityDetail';

export const Route = createFileRoute('/admin/activities/$type/$id')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
