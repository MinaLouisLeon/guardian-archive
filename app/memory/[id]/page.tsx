import { notFound } from "next/navigation";
import { isMemoryId, MEMORY_IDS } from "@/engine/graph";
import MemoryPlayer from "@/memories/MemoryPlayer";

export function generateStaticParams() {
  return MEMORY_IDS.map((id) => ({ id: String(id) }));
}

export default async function MemoryPage({ params }: PageProps<"/memory/[id]">) {
  const id = Number((await params).id);
  if (!isMemoryId(id)) notFound();
  return <MemoryPlayer memoryId={id} />;
}
