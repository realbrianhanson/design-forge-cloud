import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/About';

export const Route = createFileRoute('/about')({
  loader: loadPublicPage,
  component: Page,
});
