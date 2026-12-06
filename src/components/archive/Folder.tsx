import type { MemoryStatus } from "@/engine/types";

type Props = {
  title: string;
  status: MemoryStatus;
  /** A glowing crack (the secret): shown on the theatre folder once all four traces are found. */
  cracked?: boolean;
  onClick: () => void;
};

// The folder tells its state without words:
// locked = dusty and unreadable · open = lit and named · saved = gold seal · lost = holed and see-through.
const BODY: Record<MemoryStatus, string> = {
  locked: "bg-stone-700/70 text-stone-500 blur-[0.6px] saturate-50",
  open: "bg-amber-100/15 text-amber-50 shadow-[0_0_18px_2px] shadow-amber-200/40 ring-1 ring-amber-200/70",
  saved: "bg-amber-700/40 text-amber-50 ring-1 ring-amber-400",
  lost: "bg-transparent text-zinc-400 opacity-45 border border-dashed border-zinc-500",
};
const STATE_LABEL: Record<MemoryStatus, string> = { locked: "مقفول", open: "مفتوح", saved: "محفوظ", lost: "ضايع" };

export default function Folder({ title, status, cracked, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      data-status={status}
      aria-label={status === "locked" ? `مجلد ${STATE_LABEL[status]}` : `${title}، ${STATE_LABEL[status]}`}
      className={`relative flex h-32 w-full flex-col items-center justify-end gap-1 overflow-hidden rounded-t-md rounded-b-sm px-2 pb-3 text-center ${BODY[status]}`}
    >
      {/* tab */}
      <span aria-hidden className="absolute -top-0 start-3 h-3 w-10 rounded-b bg-white/10" />
      {/* dust on locked folders */}
      {status === "locked" && (
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#8a826f55,transparent_60%)]" />
      )}
      {/* holes on lost folders */}
      {status === "lost" && (
        <span aria-hidden className="absolute inset-0">
          <i className="absolute start-3 top-5 size-4 rounded-full bg-black" />
          <i className="absolute end-5 top-9 size-6 rounded-full bg-black" />
          <i className="absolute start-1/2 top-16 size-3 rounded-full bg-black" />
        </span>
      )}
      {/* gold seal on saved folders */}
      {status === "saved" && (
        <span
          aria-hidden
          className="absolute end-2 top-2 flex size-8 items-center justify-center rounded-full bg-amber-400 text-sm text-black shadow"
        >
          ✦
        </span>
      )}
      {cracked && (
        <span aria-hidden className="absolute inset-y-2 start-1/2 w-0.5 bg-amber-200 shadow-[0_0_10px_3px] shadow-amber-300" />
      )}
      <span className="relative text-sm font-semibold leading-tight">{status === "locked" ? "؟؟؟" : title}</span>
    </button>
  );
}
