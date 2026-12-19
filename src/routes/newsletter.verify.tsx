import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/newsletter/NewsletterVerify';

export const Route = createFileRoute('/newsletter/verify')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
