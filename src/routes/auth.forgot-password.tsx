import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/auth/ForgotPassword';

export const Route = createFileRoute('/auth/forgot-password')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
