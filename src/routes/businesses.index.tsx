import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/Businesses';

export const Route = createFileRoute('/businesses/')({
  loader: loadPublicPage,
  component: Page,
});
