import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { SpeedInsights } from "@vercel/speed-insights/react";

import { App } from "~/components/app";
import { watchInstallPrompt } from "~/lib/install-prompt";
import { createAppRouter, createQueryClient } from "~/lib/router";
import { leaveSplashAfterFirstRoute } from "~/lib/splash";

import "~/locales/i18n";
import "~/lib/zod-error-map";

import "~/styles/index.css";

watchInstallPrompt();

const queryClient = createQueryClient();
const router = createAppRouter({ queryClient });

const rootElement = document.getElementById("app");
if (!rootElement) throw new Error("index.html has no #app element");

leaveSplashAfterFirstRoute(router);

createRoot(rootElement).render(
  <StrictMode>
    {import.meta.env.PROD && <SpeedInsights />}
    <App queryClient={queryClient} router={router} />
  </StrictMode>,
);
