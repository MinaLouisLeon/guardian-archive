import { describe, expect, it } from "vitest";
import { BODY, CASE_RING, collide, nearDoor, nearRelic, RELIC_NEAR, inputFromKeys, look, PITCH_LIMIT, ROOM_R, step, stickInput, STICK_DEAD, WALK_SPEED } from "./walk";

const room = { cx: 10, cz: -20 };
const still = { forward: 0, strafe: 0, turn: 0 };
const dist = (p: { x: number; z: number }) => Math.hypot(p.x - room.cx, p.z - room.cz);

describe("walking in the museum room", () => {
  it("walks forward along the view at walking speed", () => {
    const p = step(room, { x: room.cx, z: room.cz, yaw: 0, pitch: 0 }, { ...still, forward: 1 }, 1);
    expect(p.x).toBeCloseTo(room.cx);
    expect(p.z).toBeCloseTo(room.cz - WALK_SPEED); // yaw 0 looks along −Z
  });

  it("diagonals are not faster", () => {
    const p = step(room, { x: room.cx, z: room.cz, yaw: 0, pitch: 0 }, { ...still, forward: 1, strafe: 1 }, 1);
    expect(dist(p)).toBeCloseTo(WALK_SPEED);
  });

  it("cannot walk through the round wall", () => {
    // Facing +Z (Blender −Y): the clear aisle towards the front window (270°), no case in the way.
    let p = { x: room.cx, z: room.cz, yaw: Math.PI, pitch: 0 };
    for (let i = 0; i < 200; i++) p = step(room, p, { ...still, forward: 1 }, 0.1);
    expect(dist(p)).toBeCloseTo(ROOM_R - BODY);
  });

  it("cannot walk into a display case", () => {
    // The relic case stands at 0° (+X); walk straight at it from the centre.
    let p = { x: room.cx, z: room.cz, yaw: -Math.PI / 2, pitch: 0 }; // facing +X
    for (let i = 0; i < 200; i++) p = step(room, p, { ...still, forward: 1 }, 0.1);
    expect(p.x - room.cx).toBeLessThan(CASE_RING - 0.4 - BODY + 1e-6);
  });

  it("a point inside a case is moved out of it", () => {
    const out = collide(room, room.cx + CASE_RING, room.cz);
    expect(Math.abs(out.x - (room.cx + CASE_RING)) >= 0.4 + BODY - 1e-6 || Math.abs(out.z - room.cz) >= 0.8 + BODY - 1e-6).toBe(true);
  });

  it("looking up and down stops before the view flips", () => {
    expect(look({ x: 0, z: 0, yaw: 0, pitch: 0 }, 0, -100000).pitch).toBe(PITCH_LIMIT);
    expect(look({ x: 0, z: 0, yaw: 0, pitch: 0 }, 0, 100000).pitch).toBe(-PITCH_LIMIT);
  });

  it("arrows and WASD both walk; ←/→ turn, A/D step sideways", () => {
    expect(inputFromKeys(new Set(["ArrowUp"]))).toEqual({ forward: 1, strafe: 0, turn: 0 });
    expect(inputFromKeys(new Set(["KeyS", "KeyA"]))).toEqual({ forward: -1, strafe: -1, turn: 0 });
    expect(inputFromKeys(new Set(["ArrowRight"]))).toEqual({ forward: 0, strafe: 0, turn: 1 });
  });

  it("near the relic: close to its case, not from the room's centre or the far side", () => {
    expect(nearRelic(room, room.cx, room.cz)).toBe(false); // where walking starts, more or less
    expect(nearRelic(room, room.cx + CASE_RING - 1.2, room.cz)).toBe(true); // in front of the case
    expect(nearRelic(room, room.cx + CASE_RING, room.cz + 1.6)).toBe(true); // beside it
    expect(nearRelic(room, room.cx - CASE_RING, room.cz)).toBe(false); // the opposite case
    // The closest the case lets the visitor stand is inside the zone.
    const front = collide(room, room.cx + CASE_RING - 0.1, room.cz);
    expect(Math.hypot(front.x - (room.cx + CASE_RING), front.z - room.cz)).toBeLessThan(RELIC_NEAR);
  });

  it("near the secret door: against the wall at 90° (glTF −Z), not from the centre or the window side", () => {
    expect(nearDoor(room, room.cx, room.cz)).toBe(false);
    expect(nearDoor(room, room.cx, room.cz + ROOM_R - 1)).toBe(false); // the front window side
    // Walk straight at the door: the wall stops the visitor inside the zone.
    let p = { x: room.cx, z: room.cz, yaw: 0, pitch: 0 }; // facing −Z
    for (let i = 0; i < 200; i++) p = step(room, p, { ...still, forward: 1 }, 0.1);
    expect(nearDoor(room, p.x, p.z)).toBe(true);
  });

  it("the joystick: dead zone, forward is up, speed grows to the rim and no further", () => {
    expect(stickInput(5, -5, 60)).toEqual({ forward: 0, strafe: 0, turn: 0 }); // resting thumb
    const up = stickInput(0, -60, 60);
    expect(up.forward).toBeCloseTo(1);
    expect(up.strafe).toBeCloseTo(0);
    expect(stickInput(60, 0, 60).strafe).toBeCloseTo(1); // right
    expect(stickInput(0, 60, 60).forward).toBeCloseTo(-1); // down walks back
    const half = stickInput(0, -(60 * (1 + STICK_DEAD)) / 2, 60).forward;
    expect(half).toBeGreaterThan(0.4);
    expect(half).toBeLessThan(0.6);
    expect(stickInput(0, -600, 60).forward).toBeCloseTo(1); // pushed past the rim
    const diag = stickInput(100, -100, 60);
    expect(Math.hypot(diag.forward, diag.strafe)).toBeCloseTo(1);
  });
});
