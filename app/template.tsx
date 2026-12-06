// A simple fade between screens (start → archive → memory → archive). Calm under reduced motion (see globals.css).
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="fade-in flex flex-1 flex-col">{children}</div>;
}
