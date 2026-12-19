import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/Briefings';

export const Route = createFileRoute('/briefings/$slug')({
  loader: loadPublicPage,
  component: Page,
});
