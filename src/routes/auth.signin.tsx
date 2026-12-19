import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/auth/SignIn';

export const Route = createFileRoute('/auth/signin')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
