import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/newsletter/NewsletterUnsubscribe';

export const Route = createFileRoute('/newsletter/unsubscribe')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
