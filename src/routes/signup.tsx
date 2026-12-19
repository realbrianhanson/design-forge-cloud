import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/signup')({
  beforeLoad: ({ params, location }) => {
    throw redirect({ href: '/auth/signup' + location.searchStr + (location.hash ? '#' + location.hash : ''), statusCode: 301 });
  },
});
