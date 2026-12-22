import { StrictMode } from "react";
import { createMemoryHistory } from "@tanstack/react-router";
import { render } from "vitest-browser-react";

import { App } from "~/components/app";
import { createAppRouter, createQueryClient } from "~/lib/router";

// The whole app at `path`, as main.tsx mounts it, over the test browser's own database. Returns the router, to read
// where the app went.
export async function renderApp(path: string) {
  const queryClient = createQueryClient();
  const router = createAppRouter({
    queryClient,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  // Resolved before the first render, so the test starts on the page.
  await router.load();

  await render(
    <StrictMode>
      <App queryClient={queryClient} router={router} />
    </StrictMode>,
  );
  return { router };
}
