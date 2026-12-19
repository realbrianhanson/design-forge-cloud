import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/Index';

export const Route = createFileRoute('/')({
  loader: loadPublicPage,
  component: Page,
});
