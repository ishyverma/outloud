/** Moods the tutor may choose for itself, written as [mood:proud] at the start of a reply. */
export const TUTOR_MOODS = ['calm', 'happy', 'proud', 'curious', 'caring', 'surprised'] as const;
export type TutorMood = (typeof TUTOR_MOODS)[number];

/** Everything Pip can do with its face, including what the page decides. */
export type Mood = TutorMood | 'wave' | 'listening' | 'thinking' | 'sleepy' | 'cheer';

const TAG = /\[mood:\s*([a-z]+)\s*\]/gi;

export function moodIn(text: string): TutorMood | undefined {
  const name = [...text.matchAll(TAG)].at(-1)?.[1]?.toLowerCase();
  return TUTOR_MOODS.find((m) => m === name);
}
/** Also drops a tag that has only half arrived. */
export const withoutMood = (text: string) =>
  text.replace(TAG, '').replace(/\[(m(o(o(d(:\s*[a-z]*\s*)?)?)?)?)?$/i, '');

/** How each mood changes the speed of the voice. */
export const PACE: Record<TutorMood, number> = {
  calm: 1.05,
  happy: 1.1,
  proud: 1.12,
  curious: 1.05,
  caring: 0.97,
  surprised: 1.13,
};

/** Where every part of Pip sits. Angles are in radians, lengths in body radiuses. */
export interface Face {
  /** 0 closed, 1 normal, above 1 wide. */
  open: number;
  /** 1 turns the eyes into happy arcs. */
  joy: number;
  lookX: number;
  lookY: number;
  browY: number;
  /** Positive looks worried, negative looks determined. */
  browTilt: number;
  /** Raises one brow, for curiosity. */
  browSplit: number;
  /** Positive smiles. */
  smile: number;
  wide: number;
  mouth: number;
  /** The body leans, turns and nods. */
  tilt: number;
  turn: number;
  nod: number;
  lift: number;
  blush: number;
  /** Positive perks the ears up, negative lets them fall. */
  ears: number;
  /** Arms: 0 rests at the side, 2.5 is straight up. */
  left: number;
  right: number;
  /** Arms swing to the front of the body. */
  leftIn: number;
  rightIn: number;
}

const REST: Face = {
  open: 1,
  joy: 0,
  lookX: 0,
  lookY: 0,
  browY: 0,
  browTilt: 0,
  browSplit: 0,
  smile: 0.07,
  wide: 0.125,
  mouth: 0.012,
  tilt: 0,
  turn: 0,
  nod: 0,
  lift: 0,
  blush: 0.3,
  ears: 0,
  left: 0,
  right: 0,
  leftIn: 0,
  rightIn: 0,
};

export const FACES: Record<Mood, Face> = {
  calm: REST,
  wave: {
    ...REST,
    smile: 0.08,
    wide: 0.13,
    mouth: 0.11,
    tilt: 0.12,
    ears: 0.15,
    blush: 0.6,
    right: 1.65,
  },
  happy: {
    ...REST,
    joy: 1,
    smile: 0.09,
    wide: 0.15,
    mouth: 0.12,
    browY: 0.03,
    lift: 0.05,
    ears: 0.2,
    blush: 0.8,
    left: 0.5,
    right: 0.5,
  },
  proud: {
    ...REST,
    joy: 1,
    smile: 0.1,
    wide: 0.18,
    mouth: 0.17,
    browY: 0.06,
    nod: -0.1,
    lift: 0.14,
    ears: 0.35,
    blush: 0.9,
    left: 1.6,
    right: 1.6,
  },
  curious: {
    ...REST,
    open: 1.1,
    browY: 0.04,
    browSplit: 0.09,
    smile: 0.035,
    wide: 0.075,
    tilt: -0.24,
    turn: 0.14,
    ears: 0.25,
    lookY: 0.12,
    rightIn: 0.7,
    right: 0.5,
  },
  caring: {
    ...REST,
    open: 0.8,
    browY: 0.02,
    browTilt: 0.42,
    smile: 0.045,
    wide: 0.08,
    tilt: 0.13,
    nod: 0.1,
    ears: -0.35,
    blush: 0.7,
    left: 0.35,
    right: 0.35,
    leftIn: 1,
    rightIn: 1,
  },
  surprised: {
    ...REST,
    open: 1.25,
    browY: 0.12,
    smile: -0.01,
    wide: 0.055,
    mouth: 0.12,
    nod: -0.08,
    lift: 0.08,
    ears: 0.5,
    left: 1.1,
    right: 1.1,
  },
  listening: {
    ...REST,
    open: 1.1,
    browY: 0.05,
    smile: 0.05,
    wide: 0.085,
    tilt: -0.17,
    turn: -0.12,
    nod: 0.05,
    ears: 0.6,
  },
  thinking: {
    ...REST,
    open: 0.92,
    lookX: 0.6,
    lookY: 0.75,
    browY: 0.03,
    browSplit: 0.07,
    smile: -0.012,
    wide: 0.06,
    tilt: 0.1,
    turn: 0.2,
    nod: -0.07,
    blush: 0.15,
    ears: -0.1,
    left: 0.7,
    leftIn: 1.1,
  },
  sleepy: {
    ...REST,
    open: 0,
    browY: -0.03,
    smile: 0.03,
    wide: 0.055,
    mouth: 0.03,
    tilt: 0.16,
    nod: 0.16,
    blush: 0.4,
    ears: -0.55,
  },
  /** Calling out into a microphone. */
  cheer: {
    ...REST,
    open: 1.1,
    smile: 0.09,
    wide: 0.165,
    mouth: 0.17,
    browY: 0.06,
    tilt: 0.08,
    turn: -0.25,
    ears: 0.3,
    blush: 0.6,
    left: 0,
    leftIn: 0.98,
    right: 1.5,
  },
};
