import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/news/crime-map')({
  beforeLoad: ({ params, location }) => {
    throw redirect({ href: '/crime' + location.searchStr + (location.hash ? '#' + location.hash : ''), statusCode: 301 });
  },
});
