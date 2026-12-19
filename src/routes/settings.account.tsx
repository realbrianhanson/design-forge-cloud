import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/settings/AccountSettings';

export const Route = createFileRoute('/settings/account')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
