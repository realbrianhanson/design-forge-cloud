import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/signin')({
  beforeLoad: ({ params, location }) => {
    throw redirect({ href: '/auth/signin' + location.searchStr + (location.hash ? '#' + location.hash : ''), statusCode: 301 });
  },
});
