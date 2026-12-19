import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/article/$slug')({
  beforeLoad: ({ params, location }) => {
    throw redirect({ href: '/news/' + encodeURIComponent(params.slug) + location.searchStr + (location.hash ? '#' + location.hash : ''), statusCode: 301 });
  },
});
