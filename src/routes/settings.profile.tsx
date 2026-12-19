import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/settings/ProfileSettings';

export const Route = createFileRoute('/settings/profile')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
