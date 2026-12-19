import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/Topics';

export const Route = createFileRoute('/topics/$slug')({
  loader: loadPublicPage,
  component: Page,
});
