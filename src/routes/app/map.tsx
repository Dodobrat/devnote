import { createFileRoute } from "@tanstack/react-router";

import { MapPage } from "~/pages/app/map/components/map-page";

export const Route = createFileRoute("/app/map")({
  component: MapPage,
});
