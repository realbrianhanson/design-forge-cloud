import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/feed.xml')({
  server: {
    handlers: {
      GET: async () => (await import('@/lib/discovery.server')).rss(),
    },
  },
});
