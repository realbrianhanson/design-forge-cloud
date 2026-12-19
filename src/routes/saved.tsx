import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/Saved';

export const Route = createFileRoute('/saved')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
