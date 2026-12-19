import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/HurricaneCentral';

export const Route = createFileRoute('/weather/hurricane')({
  loader: loadPublicPage,
  component: Page,
});
