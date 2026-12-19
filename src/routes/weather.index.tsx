import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/Weather';

export const Route = createFileRoute('/weather/')({
  loader: loadPublicPage,
  component: Page,
});
