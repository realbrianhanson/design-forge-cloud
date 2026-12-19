import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/business/$slug')({
  beforeLoad: ({ params, location }) => {
    throw redirect({ href: '/businesses/' + encodeURIComponent(params.slug) + location.searchStr + (location.hash ? '#' + location.hash : ''), statusCode: 301 });
  },
});
