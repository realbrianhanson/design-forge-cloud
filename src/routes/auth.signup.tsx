import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/auth/SignUp';

export const Route = createFileRoute('/auth/signup')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
