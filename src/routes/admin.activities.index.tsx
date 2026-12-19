import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminActivities';

export const Route = createFileRoute('/admin/activities/')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
