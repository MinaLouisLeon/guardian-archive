import type { TraceId } from "@/engine/types";

// Four small empty slots with no explanation; each fills when its trace is found.
export default function TraceSlots({ found }: { found: TraceId[] }) {
  return (
    <ul className="flex gap-2" aria-label={`الآثار: ${found.length} من ٤`}>
      {([1, 2, 3, 4] as const).map((t) => (
        <li
          key={t}
          className={`size-7 rotate-45 rounded-sm border ${
            found.includes(t) ? "border-amber-300 bg-amber-300/80 shadow-[0_0_8px] shadow-amber-300" : "border-zinc-600"
          }`}
        />
      ))}
    </ul>
  );
}
