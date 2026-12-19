import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/settings/NotificationSettings';

export const Route = createFileRoute('/settings/notifications')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
