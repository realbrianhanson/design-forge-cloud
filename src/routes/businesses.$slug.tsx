import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/BusinessDetail';

export const Route = createFileRoute('/businesses/$slug')({
  loader: loadPublicPage,
  component: Page,
});
