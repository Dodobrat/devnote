import { TanStackDevtools } from "@tanstack/react-devtools";
import { FormDevtoolsPanel } from "@tanstack/react-form-devtools";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";

// Development only: `devtools()` in vite.config.ts takes it out of the production build.
export function Devtools() {
  return (
    <TanStackDevtools
      config={{ hideUntilHover: true, position: "middle-left" }}
      plugins={[
        {
          name: "TanStack Router",
          render: <TanStackRouterDevtoolsPanel />,
          defaultOpen: true,
        },
        { name: "TanStack Query", render: <ReactQueryDevtoolsPanel /> },
        { name: "TanStack Form", render: <FormDevtoolsPanel /> },
      ]}
    />
  );
}
