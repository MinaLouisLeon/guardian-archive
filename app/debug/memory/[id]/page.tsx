import { notFound } from "next/navigation";
import { isMemoryId, MEMORY_IDS } from "@/engine/graph";
import MemoryPlayer from "@/memories/MemoryPlayer";

export function generateStaticParams() {
  return MEMORY_IDS.map((id) => ({ id: String(id) }));
}

// A memory played alone: ignores locks and never touches the saved game.
export default async function DebugMemoryPage({ params }: PageProps<"/debug/memory/[id]">) {
  const id = Number((await params).id);
  if (!isMemoryId(id)) notFound();
  return <MemoryPlayer memoryId={id} solo backHref="/debug" />;
}
