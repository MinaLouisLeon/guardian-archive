"use client";

import { useCallback, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useSidekick } from "@mihawk-solutions/sidekick-react";
import GuardianSpot from "@/components/guardian/GuardianSpot";
import LazyDomeScene from "@/components/scene/LazyDomeScene";
import { DOME_PATH, cutFade, inRoom } from "@/components/scene/domePath";
import { WAKE_CALM_MS, WAKE_MS } from "@/components/scene/wake";
import { useIntroFlight, type LinePhase } from "./useIntroFlight";
import RotatePhoneIcon from "./RotatePhoneIcon";
import { usePortraitPhone, useTouchScreen } from "./usePortraitPhone";
import WalkStick from "./WalkStick";
import { useGameStore } from "@/engine/store";
import { useGame } from "@/engine/useGame";
import { DEMO } from "@/demo";

const DOOR_MS = 1400;
/** The intro flight ends inside the museum room (DOME_PATH seat_04); from there the visitor walks. */
const ROOM_STATION = 3;

// Where the guardian stands for each intro station in DOME_PATH: high in the night sky, beside the dome, at
// the front window, inside the museum room. Fixed spots on the screen, like the 3D picture they sit on; the
// guardian flies to the next one with the camera. Physical left/right: the picture does not mirror in RTL.
const DOME_SEATS: { id: string; at: CSSProperties }[] = [
  // intro.dome is kept in the script (with its recording) but not played for now.
  { id: "dome.descent", at: { right: "7%", top: "13%" } },
  { id: "dome.window", at: { left: "9%", top: "24%" } },
  { id: "dome.enter", at: { right: "15%", top: "30%" } },
  // max(): on a short screen (a phone on its side) the bubble needs room above the guardian.
  { id: "intro.museum", at: { left: "13%", top: "max(20%, 6.5rem)" } },
];

// While the visitor walks, the camera moves freely, so the guardian keeps to the top left corner: it waits in
// the corner and steps out a little to speak. Moving between the two is also how a line is skipped
// (Sidekick stops a line when the guardian leaves its seat). WAIT_SEAT has no line in the script.
const WAIT_SEAT = "dome.wait";
/** The station seat the flight lands on (museum line), and the line that follows it at once. */
const ROOM_SEAT = "intro.museum";
const RELIC_SEAT = "dome.relic";
const WALK_SPOTS: { seats: string[]; at: CSSProperties }[] = [
  { seats: [WAIT_SEAT, "perch"], at: { left: "2%", top: "4%" } },
  { seats: ["dome.relic", "intro.door"], at: { left: "calc(2% + 9rem)", top: "max(4%, 5.5rem)" } },
];

/**
 * Next keeps this page alive when the visitor leaves it (`cacheComponents`), with its state intact: without
 * the key, «ابدأ من الأول» → «ادخل» came back to the open door and the end card. Each start is a new run,
 * so the page is rebuilt from the top: camera, relic, crack, door and end card.
 */
export default function DomeScreen() {
  const run = useGameStore((s) => s.run);
  return <DomeJourney key={run} />;
}

function DomeJourney() {
  const router = useRouter();
  const sidekick = useSidekick();
  const { game, ready } = useGame();
  const resetGame = useGameStore((s) => s.reset);
  // The relic pressed: the room wakes (shake, flicker), then the crack shows; the visitor searches for the
  // door, and finding it turns the camera to it.
  const [waking, setWaking] = useState(false);
  const [cracked, setCracked] = useState(false);
  const [doorFound, setDoorFound] = useState(false);
  const [opening, setOpening] = useState(false);
  const [calm, setCalm] = useState(false);
  const [ended, setEnded] = useState(false); // the client demo ends here, after the door

  useEffect(() => {
    if (ready && !game.started) router.replace("/");
  }, [ready, game.started, router]);

  // Reduced-motion preference, read on the client only.
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setCalm(media.matches);
    onMotion();
    media.addEventListener("change", onMotion);
    return () => media.removeEventListener("change", onMotion);
  }, []);

  // The intro flies itself (no scroll): the camera rests at each station until the guardian's line there
  // has ended, then flies on. The guardian goes to the station's seat as the flight sets off.
  const line = sidekick.state;
  const phaseAt = (i: number): LinePhase =>
    line.lineSeatId !== DOME_SEATS[i].id ? "waiting" : line.lineState === "done" ? "done" : line.lineState === "speaking" ? "speaking" : "waiting";
  const flight = useIntroFlight({
    count: DOME_PATH.length,
    stopAt: ROOM_STATION,
    calm,
    active: ready && game.started && !cracked,
    phaseAt,
  });
  // Once the flight has landed in the museum room, the visitor walks it.
  // The crack does not stop the walk: the visitor searches for the door. Finding it ends the walk.
  const landed = flight.at === ROOM_STATION && flight.arrived;
  const walking = !opening && !doorFound && landed;
  const [atDoor, setAtDoor] = useState(false);
  const [walked, setWalked] = useState(false);
  // Walking works best with the phone on its side: upright, the room asks for it (nothing else changes,
  // and the overlay goes by itself when the phone is turned).
  const portrait = usePortraitPhone();
  const askToTurn = walking && portrait;
  const touch = useTouchScreen();
  const progress = flight.progress;
  const room = inRoom(progress);

  // The guardian while walking: as the intro lands, the museum line plays and the relic line right after it
  // (the visitor then searches the room); after that it goes back to its corner. While it speaks, walking is
  // frozen.
  const [walkSeat, setWalkSeat] = useState<string | null>(null);
  const stationSeat = DOME_SEATS[flight.at].id;
  // From the landing in the room on (walking, then going through the door), the walking seats lead: going
  // back to a station seat here would replay a line, e.g. the door line on the end card.
  const seat = landed ? (walkSeat ?? stationSeat) : stationSeat;
  // A line in the room (walking, or facing the found door).
  const talking = landed && seat !== WAIT_SEAT && line.lineSeatId === seat && line.lineState === "speaking";
  const frozen = walking && (talking || waking);
  const lineEnded = landed && seat !== WAIT_SEAT && line.lineSeatId === seat && line.lineState === "done";
  // After a walking line (ended or skipped): the museum line leads into the relic line, any other goes back
  // to the corner.
  const nextSeat = seat === ROOM_SEAT ? RELIC_SEAT : WAIT_SEAT;
  useEffect(() => {
    if (!lineEnded) return;
    const id = window.setTimeout(() => setWalkSeat(nextSeat), 600);
    return () => window.clearTimeout(id);
  }, [lineEnded, nextSeat]);
  // The relic pressed: any line stops, the room wakes (walking frozen), then the crack shows and the guardian
  // tells the visitor to search for the door.
  const crack = useCallback(() => {
    setWaking(true);
    setWalkSeat(WAIT_SEAT);
  }, []);
  useEffect(() => {
    if (!waking) return;
    const id = window.setTimeout(() => {
      setWaking(false);
      setCracked(true);
      setWalkSeat("dome.search");
    }, calm ? WAKE_CALM_MS : WAKE_MS);
    return () => window.clearTimeout(id);
  }, [waking, calm]);
  // Found: the visitor came near the door after the crack showed. The camera turns to it (seat_06) and the
  // guardian says the door line.
  const onNearDoor = useCallback(
    (near: boolean) => {
      setAtDoor(near);
      if (!near || !cracked || doorFound) return;
      setDoorFound(true);
      setWalkSeat("intro.door");
    },
    [cracked, doorFound],
  );

  // A tap on the guardian's words (or the guardian) skips: in the intro, to the next station; while
  // walking, it ends the line and walking goes on. The bubble ignores taps by default; html[data-dome-skip]
  // turns them on (app/globals.css) while there is something to skip.
  const introSkippable = !cracked && !walking && flight.arrived && flight.at < flight.last;
  const skippable = introSkippable || talking;
  const { skip } = flight;
  useEffect(() => {
    if (!skippable) return;
    const root = document.documentElement;
    root.dataset.domeSkip = "";
    const onTap = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.("[data-sidekick-bubble], [data-sidekick-mascot]")) return;
      if (talking) setWalkSeat(nextSeat);
      else skip();
    };
    document.addEventListener("pointerup", onTap);
    return () => {
      delete root.dataset.domeSkip;
      document.removeEventListener("pointerup", onTap);
    };
  }, [skippable, talking, skip, nextSeat]);
  useEffect(() => {
    if (ready && game.started) sidekick.goTo(seat);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `sidekick` changes with its own state
  }, [seat, ready]);

  // Going through: the door swings, then the meeting with the guardian (in the client demo: the end card).
  useEffect(() => {
    if (!opening) return;
    const id = window.setTimeout(() => (DEMO ? setEnded(true) : router.push("/meet")), calm ? 200 : DOOR_MS);
    return () => window.clearTimeout(id);
  }, [opening, calm, router]);

  if (!ready || !game.started) return <main className="flex-1 bg-black" aria-busy="true" />;

  return (
    <main>
      <div className={`fixed inset-0 bg-[#05070d] ${walking ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}>
        <LazyDomeScene
          progress={progress}
          relicActive={room}
          waking={waking}
          cracked={cracked}
          opening={opening}
          calm={calm}
          walking={walking}
          frozen={frozen}
          onNearDoor={onNearDoor}
          onWalked={() => setWalked(true)}
          onRelic={crack}
          onDoor={() => setOpening(true)}
        />
      </div>
      {/* Hides the cut from the main door down into the museum room. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-black" style={{ opacity: cutFade(progress) }} />
      {/* The current spot is also the guardian's perch (its idle resting place): after a line it stays
          there instead of going back to the corner. */}
      {DOME_SEATS.map((s, i) => (
        <GuardianSpot
          key={s.id}
          seats={!cracked && !walking && i === flight.at ? [s.id, "perch"] : [s.id]}
          className="fixed"
          style={s.at}
        />
      ))}
      {WALK_SPOTS.map((s) => (
        <GuardianSpot
          key={s.seats[0]}
          seats={walking ? s.seats : s.seats.filter((id) => id !== "perch")}
          className="fixed"
          style={s.at}
        />
      ))}

      <section className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 bg-gradient-to-t from-black/90 to-transparent p-4 pt-16 text-center [&_button]:pointer-events-auto [@media(max-height:500px)]:gap-1.5 [@media(max-height:500px)]:pb-2 [@media(max-height:500px)]:pt-8 [@media(max-height:500px)]:[&_.text-lg]:text-base">
        {skippable && <p className="text-sm text-zinc-300">المس كلام الحارس عشان تكمّل</p>}
        {walking && !walked && !frozen && (
          <p className="text-sm text-zinc-300">
            {touch ? "حرّك العصا عشان تتمشى، واسحب على اليمين عشان تبص حواليك" : "اتمشى بالأسهم أو W A S D، واسحب بالماوس عشان تبص حواليك"}
          </p>
        )}
        {walking && !cracked && !waking && (
          <>
            <p className="text-lg" data-relic-hint>
              اضغط على الأثر اللي بيلمع.
            </p>
            {/* Keyboard and touch fallback for the glowing relic. */}
            <button className="rounded border border-white/40 px-4 py-2" onClick={crack}>
              المس الأثر
            </button>
          </>
        )}
        {cracked && (
          <>
            <p className="text-lg text-amber-200">{atDoor || !walking ? "ظهر شق في الحيطة…" : "ظهر شق في الحيطة… دوّر عليه"}</p>
            {/* Near the door (or once going through): the button; the door itself can also be tapped in the scene. */}
            {(atDoor || !walking) && (
              <button
                className="rounded bg-amber-300 px-8 py-3 text-lg text-black disabled:opacity-60"
                disabled={opening}
                onClick={() => setOpening(true)}
              >
                ادخل الغرفة السرية
              </button>
            )}
          </>
        )}
      </section>

      {walking && touch && !portrait && <WalkStick frozen={frozen} />}

      {askToTurn && (
        <div
          role="alert"
          className="fade-in fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/90 p-8 text-center text-amber-200"
        >
          <RotatePhoneIcon />
          <p className="max-w-xs text-xl leading-relaxed">لف الموبايل بالعرض عشان تتمشى في القبة</p>
        </div>
      )}

      {ended && (
        <div className="fade-in fixed inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-black/85 p-8 text-center">
          <p className="text-3xl">يتبع…</p>
          <p className="max-w-md text-lg text-zinc-300">الغرفة السرية مستنياك في الجزء الجاي.</p>
          {/* Starting again clears the saved progress (the stored game state), so the next visitor, or the
              same one, gets the whole experience from the beginning. */}
          <button
            className="rounded border border-white/40 px-6 py-3"
            onClick={() => {
              resetGame();
              router.push("/");
            }}
          >
            ابدأ من الأول
          </button>
        </div>
      )}
    </main>
  );
}
