/**
 * The on-screen joystick's current push, written by `WalkStick` (DOM) and read every frame by the scene
 * (canvas). A plain module value on purpose: it changes many times a second and nothing re-renders for it.
 */
export const touchWalk = { forward: 0, strafe: 0 };
