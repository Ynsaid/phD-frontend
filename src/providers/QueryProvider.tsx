
import type { ReactNode } from 'react';

import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

import { ApiError } from '@/api/client';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,

      gcTime: 5 * 60_000,

      refetchOnWindowFocus: true,

      refetchOnReconnect: true,

      retry: (failureCount, error) => {
        if (error instanceof ApiError) {
          if (
            error.status >= 400 &&
            error.status < 500
          ) {
            return false;
          }
        }

        return failureCount < 2;
      },
    },

    mutations: {
      retry: false,
    },
  },
});

export function QueryProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
