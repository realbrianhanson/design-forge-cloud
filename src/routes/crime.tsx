import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/CrimeMap';

export const Route = createFileRoute('/crime')({
  loader: loadPublicPage,
  component: Page,
});
