import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/EventSubmit';

export const Route = createFileRoute('/events/submit')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
