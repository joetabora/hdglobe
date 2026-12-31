"use client";

import dynamic from "next/dynamic";

const GlobeCanvas = dynamic(() => import("@/components/GlobeCanvas"), {
  ssr: false,
  loading: () => <div className="globe-loading">Loading Harley Globe…</div>,
});

export default function GlobeLoader() {
  return <GlobeCanvas />;
}
