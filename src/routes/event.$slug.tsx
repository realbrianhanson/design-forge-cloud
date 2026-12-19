import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/event/$slug')({
  beforeLoad: ({ params, location }) => {
    throw redirect({ href: '/events/' + encodeURIComponent(params.slug) + location.searchStr + (location.hash ? '#' + location.hash : ''), statusCode: 301 });
  },
});
