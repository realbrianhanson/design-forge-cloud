import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/CrimeSection';

export const Route = createFileRoute('/news/crime')({
  loader: loadPublicPage,
  component: Page,
});
