"use client";

import dynamic from "next/dynamic";

// three.js and the scene code load only in the browser, in their own bundle.
const LazySceneViewer = dynamic(() => import("./SceneViewer"), {
  ssr: false,
  loading: () => <div className="h-full w-full" aria-hidden />,
});

export default LazySceneViewer;
