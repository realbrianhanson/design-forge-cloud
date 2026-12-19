import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/News';

export const Route = createFileRoute('/news/')({
  loader: loadPublicPage,
  component: Page,
});
