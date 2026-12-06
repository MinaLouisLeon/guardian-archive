/**
 * Walking in the museum room under the dome: first person, on the floor, kept inside the round wall and out
 * of the display cases. Pure math (no three.js) so it can be tested.
 *
 * The room's sizes mirror blender/scenes/dome.py (build_museum_room); change them together. Coordinates are
 * the glTF ones (Y up): the floor is the XZ plane, Blender's +Y is glTF −Z.
 */

/** Inner face of the drum wall: DRUM_R (8.0) − 0.4. */
export const ROOM_R = 7.6;
/** The display cases stand in a ring at this distance from the centre. */
export const CASE_RING = 4.6;
/** Case plinth footprint: long side along the wall, short side towards the centre. */
export const CASE_LONG = 1.6;
export const CASE_SHORT = 0.8;
/** Degrees, Blender's convention (0 = +X, counter-clockwise seen from above); 90 = the secret door. */
export const CASE_ANGLES = [0, 60, 120, 180, 240, 300] as const;
/** Eye height above the floor. */
export const EYE = 1.6;
/** How close the visitor's body may come to a wall or a case. */
export const BODY = 0.35;

/** Walking speed, m/s (a slow museum pace). */
export const WALK_SPEED = 1.6;
/** Turning speed with the arrow keys, rad/s. */
export const TURN_SPEED = 1.8;
/** Looking up and down stops here (radians), so the view never flips. */
export const PITCH_LIMIT = (60 * Math.PI) / 180;
/** Radians turned per pixel of mouse drag. */
export const DRAG_LOOK = 0.004;

export type WalkPose = { x: number; z: number; yaw: number; pitch: number };
/** -1..1 on each axis: forward (+) / back, right (+) / left, turn right (+) / left. */
export type WalkInput = { forward: number; strafe: number; turn: number };
export type Room = { cx: number; cz: number };

/** A case as an oriented rectangle on the floor: centre, its long axis (unit) and half sizes. */
type Box = { x: number; z: number; ax: number; az: number; halfLong: number; halfShort: number };

export function caseBoxes(room: Room): Box[] {
  return CASE_ANGLES.map((deg) => {
    const a = (deg * Math.PI) / 180;
    // Blender (cos a, sin a) on its XY floor is glTF (cos a, −sin a) on XZ; the long side runs along the
    // tangent, which is (sin a, cos a) in glTF.
    return {
      x: room.cx + CASE_RING * Math.cos(a),
      z: room.cz - CASE_RING * Math.sin(a),
      ax: Math.sin(a),
      az: Math.cos(a),
      halfLong: CASE_LONG / 2 + BODY,
      halfShort: CASE_SHORT / 2 + BODY,
    };
  });
}

/** Moves a floor point to the nearest place the visitor may stand: inside the wall, outside every case. */
export function collide(room: Room, x: number, z: number): { x: number; z: number } {
  const boxes = caseBoxes(room);
  for (let pass = 0; pass < 3; pass++) {
    for (const b of boxes) {
      const dx = x - b.x;
      const dz = z - b.z;
      const along = dx * b.ax + dz * b.az; // on the long axis
      const across = dx * -b.az + dz * b.ax; // on the short axis
      const inLong = b.halfLong - Math.abs(along);
      const inShort = b.halfShort - Math.abs(across);
      if (inLong <= 0 || inShort <= 0) continue;
      // Inside: step out the shorter way.
      if (inLong < inShort) {
        const d = Math.sign(along || 1) * inLong;
        x += b.ax * d;
        z += b.az * d;
      } else {
        const d = Math.sign(across || 1) * inShort;
        x += -b.az * d;
        z += b.ax * d;
      }
    }
    const rx = x - room.cx;
    const rz = z - room.cz;
    const r = Math.hypot(rx, rz);
    const max = ROOM_R - BODY;
    if (r > max) {
      x = room.cx + (rx / r) * max;
      z = room.cz + (rz / r) * max;
    }
  }
  return { x, z };
}

/**
 * One frame of walking. Yaw 0 looks along −Z (three.js cameras); positive yaw turns left, as three.js
 * rotation does, so "turn right" lowers it.
 */
export function step(room: Room, pose: WalkPose, input: WalkInput, dt: number): WalkPose {
  const yaw = pose.yaw - input.turn * TURN_SPEED * dt;
  const len = Math.hypot(input.forward, input.strafe);
  const k = len > 1 ? 1 / len : 1; // diagonals are not faster
  const f = input.forward * k * WALK_SPEED * dt;
  const s = input.strafe * k * WALK_SPEED * dt;
  // Forward is (−sin yaw, −cos yaw); right is (cos yaw, −sin yaw).
  const x = pose.x - Math.sin(yaw) * f + Math.cos(yaw) * s;
  const z = pose.z - Math.cos(yaw) * f - Math.sin(yaw) * s;
  return { ...collide(room, x, z), yaw, pitch: pose.pitch };
}

/** Mouse (or finger) drag: right turns right, up looks up. */
export function look(pose: WalkPose, dxPx: number, dyPx: number): WalkPose {
  const pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pose.pitch - dyPx * DRAG_LOOK));
  return { ...pose, yaw: pose.yaw - dxPx * DRAG_LOOK, pitch };
}

/** The relic's case stands at 0° (Blender +X, glTF +X) in the ring; RELIC_CASE in dome.py. */
export const RELIC_ANGLE = 0;
/** Within this distance (m) of the relic's case the guardian speaks about it. */
export const RELIC_NEAR = 2.2;

/** The visitor stands near the relic's case (measured on the floor, from the case's centre). */
export function nearRelic(room: Room, x: number, z: number): boolean {
  const a = (RELIC_ANGLE * Math.PI) / 180;
  return Math.hypot(x - (room.cx + CASE_RING * Math.cos(a)), z - (room.cz - CASE_RING * Math.sin(a))) <= RELIC_NEAR;
}

/** The secret door is in the drum wall at 90° (Blender +Y, glTF −Z); DOOR_SEGS in dome.py. */
export const DOOR_ANGLE = 90;
/** Within this distance (m) of the secret door the visitor can go through. */
export const DOOR_NEAR = 2.2;

/** The visitor stands near the secret door (measured on the floor, from the door in the wall). */
export function nearDoor(room: Room, x: number, z: number): boolean {
  const a = (DOOR_ANGLE * Math.PI) / 180;
  return Math.hypot(x - (room.cx + ROOM_R * Math.cos(a)), z - (room.cz - ROOM_R * Math.sin(a))) <= DOOR_NEAR;
}

/** The joystick's dead zone: a thumb resting on it does not walk (fraction of its radius). */
export const STICK_DEAD = 0.15;

/**
 * Joystick thumb offset (px from its centre) → walking input. Inside the dead zone nothing moves; outside,
 * speed grows smoothly from zero to the keyboard's top speed at the rim (pushing farther is clamped).
 * Up is forward, right is a step right.
 */
export function stickInput(dx: number, dy: number, radius: number): WalkInput {
  const px = Math.hypot(dx, dy);
  const mag = px / radius;
  if (mag <= STICK_DEAD) return { forward: 0, strafe: 0, turn: 0 };
  const k = Math.min(1, (mag - STICK_DEAD) / (1 - STICK_DEAD)) / px; // unit direction × eased length
  return { forward: -dy * k, strafe: dx * k, turn: 0 };
}

/** Keys held → walking input. Arrows and WASD; ←/→ turn, A/D step sideways. */
export function inputFromKeys(held: ReadonlySet<string>): WalkInput {
  const on = (...codes: string[]) => (codes.some((c) => held.has(c)) ? 1 : 0);
  return {
    forward: on("ArrowUp", "KeyW") - on("ArrowDown", "KeyS"),
    strafe: on("KeyD") - on("KeyA"),
    turn: on("ArrowRight") - on("ArrowLeft"),
  };
}

/** Keys the walk uses (their default action, like scrolling, is stopped while walking). */
export const WALK_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"]);
