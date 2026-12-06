"use client";

import dynamic from "next/dynamic";

// three.js loads only in the browser, in its own bundle, when a memory is entered.
const LazyPlaceholderScene = dynamic(() => import("./PlaceholderScene"), {
  ssr: false,
  loading: () => <div className="h-full w-full" aria-hidden />,
});

export default LazyPlaceholderScene;
