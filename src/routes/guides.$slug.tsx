import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/Guides';

export const Route = createFileRoute('/guides/$slug')({
  loader: loadPublicPage,
  component: Page,
});
