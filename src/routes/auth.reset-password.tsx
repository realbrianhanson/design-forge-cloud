import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/auth/ResetPassword';

export const Route = createFileRoute('/auth/reset-password')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
