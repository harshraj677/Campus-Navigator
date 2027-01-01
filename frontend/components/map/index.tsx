"use client";

import dynamic from "next/dynamic";
import { Loading } from "@/components/ui";

/** Leaflet needs the browser, so the map is never rendered on the server. */
export const CampusMap = dynamic(() => import("./CampusMap"), {
  ssr: false,
  loading: () => <Loading label="Loading map…" />,
});
