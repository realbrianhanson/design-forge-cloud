import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/Neighborhoods';

export const Route = createFileRoute('/neighborhoods/')({
  loader: loadPublicPage,
  component: Page,
});
