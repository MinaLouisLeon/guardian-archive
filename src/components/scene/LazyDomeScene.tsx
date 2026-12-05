"use client";

import dynamic from "next/dynamic";

const LazyDomeScene = dynamic(() => import("./DomeScene"), {
  ssr: false,
  loading: () => <div className="h-full w-full" aria-hidden />,
});

export default LazyDomeScene;
