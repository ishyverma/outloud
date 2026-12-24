'use client';
import { type ReactNode, useEffect, useState } from 'react';
import { sounds } from '@/lib/sounds';
import { Gl, useLatest } from '../gl';
import { Confetti } from '../win';
import { Box } from './solid';

const W = 170;
const D = 118;

/** The box itself: a hinged lid on a base. */
export function ChestBody({ open, shut }: { open?: boolean; shut?: boolean }) {
  return (
    <span
      className="chest relative block"
      data-open={open || undefined}
      data-shut={shut || undefined}
      style={{ width: W, height: 130 }}
    >
      <span className="absolute bottom-0 left-0 [transform-style:preserve-3d]">
        <Box w={`${W}px`} h="84px" d={`${D}px`} color="#2f62ff">
          <span className="grid h-full w-full place-items-start justify-center border-x-[14px] border-[#ffc233]">
            <span className="mt-1.5 grid h-9 w-8 place-items-center rounded-md border-2 border-[#1c3390] bg-[#ffd976]">
              <span className="h-3 w-1.5 rounded-full bg-ink" />
            </span>
          </span>
        </Box>
      </span>
      <span
        className="chest-lid"
        style={{ bottom: 84, ['--d' as string]: `${D + 8}px`, marginLeft: -4 }}
      >
        <Box w={`${W + 8}px`} h="38px" d={`${D + 8}px`} color="#4d7dff">
          <span className="h-full w-full border-x-[14px] border-[#ffc233]" />
        </Box>
      </span>
    </span>
  );
}

/** The chest wherever it only has to stand there, open or shut. */
export function ChestView({ open, className }: { open: boolean; className: string }) {
  const state = useLatest({ open, eager: false });
  return (
    <Gl
      className={`relative ${className}`}
      beat={open}
      load={async () => (await import('@/lib/gl/chest-scene')).chest(state)}
    >
      <span className="scene block origin-top-left scale-[0.6]">
        <ChestBody open={open} />
      </span>
    </Gl>
  );
}

export function Chest({ children, onOpen }: { children: ReactNode; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  const state = useLatest({ open, eager: !open });
  useEffect(() => {
    if (open) return;
    // In time with the lid.
    sounds.rattle();
    const t = setInterval(sounds.rattle, 2100);
    return () => clearInterval(t);
  }, [open]);
  return (
    <button
      type="button"
      aria-label={open ? 'The open chest' : 'Open the chest'}
      disabled={open}
      onClick={() => {
        setOpen(true);
        sounds.chest();
        setTimeout(onOpen, 900);
      }}
      className="relative mx-auto mt-2 block h-[25rem] w-full max-w-md"
    >
      {open && <Confetti />}
      {open && <span className="rays absolute -inset-10 bg-pip/70" aria-hidden="true" />}
      <Gl
        className="absolute inset-0"
        beat={open}
        load={async (host) => {
          const { chest } = await import('@/lib/gl/chest-scene');
          // The toy is drawn below, flat, for the scene to make solid.
          return chest(state, host.querySelector<SVGSVGElement>('[data-prize] svg') ?? undefined);
        }}
      >
        <span className="absolute inset-0 grid place-items-end justify-center pb-16">
          <span
            data-prize
            className={
              open ? 'scene prize absolute top-4 left-1/2 z-10 -ml-18 block' : 'absolute hidden'
            }
          >
            {children}
          </span>
          <span className="scene block">
            <ChestBody open={open} shut={!open} />
          </span>
        </span>
      </Gl>
    </button>
  );
}
