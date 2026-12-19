import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/EventDetail';

export const Route = createFileRoute('/events/$slug')({
  loader: loadPublicPage,
  component: Page,
});
