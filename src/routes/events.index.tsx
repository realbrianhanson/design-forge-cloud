import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/Events';

export const Route = createFileRoute('/events/')({
  loader: loadPublicPage,
  component: Page,
});
