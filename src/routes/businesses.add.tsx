import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/AddBusiness';

export const Route = createFileRoute('/businesses/add')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
