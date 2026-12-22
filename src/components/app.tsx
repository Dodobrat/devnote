import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type RegisteredRouter, RouterProvider } from "@tanstack/react-router";
import { Provider as JotaiProvider } from "jotai";

import { jotaiStore } from "~/store/atoms";

type AppProps = {
  queryClient: QueryClient;
  router: RegisteredRouter;
};

export function App({ queryClient, router }: AppProps) {
  return (
    <JotaiProvider store={jotaiStore}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </JotaiProvider>
  );
}
