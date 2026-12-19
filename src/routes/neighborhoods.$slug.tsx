import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/NeighborhoodDetail';

export const Route = createFileRoute('/neighborhoods/$slug')({
  loader: loadPublicPage,
  component: Page,
});
