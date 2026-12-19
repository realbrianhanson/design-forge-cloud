import { createFileRoute } from '@tanstack/react-router';
import { loadPublicPage } from '@/lib/publicRoute';
import Page from '@/pages/ArticleDetail';

export const Route = createFileRoute('/news/$slug')({
  loader: loadPublicPage,
  component: Page,
});
