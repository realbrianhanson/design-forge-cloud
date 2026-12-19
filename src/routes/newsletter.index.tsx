import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/newsletter/NewsletterPage';

export const Route = createFileRoute('/newsletter/')({
  loader: loadPublicPage,
  component: Page,
});
