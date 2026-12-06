/** A phone turning from upright to its side (animation in globals.css; still under reduced motion). */
export default function RotatePhoneIcon() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="rotate-phone size-12" fill="none" stroke="currentColor" strokeWidth="2.5">
      <rect x="15" y="6" width="18" height="36" rx="3.5" />
      <line x1="21" y1="37" x2="27" y2="37" strokeLinecap="round" />
    </svg>
  );
}
