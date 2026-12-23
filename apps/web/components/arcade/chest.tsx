'use client';
import { type ReactNode, useState } from 'react';
import { sounds } from '@/lib/sounds';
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

export function Chest({ children, onOpen }: { children: ReactNode; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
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
      className="relative mx-auto mt-4 grid h-[25rem] w-full max-w-md place-items-end justify-center pb-16"
    >
      {open && <Confetti />}
      {open && <span className="rays absolute -inset-10 bg-pip/70" aria-hidden="true" />}
      {open && (
        <span className="scene prize absolute top-4 left-1/2 z-10 -ml-18 block">{children}</span>
      )}
      <span className="scene block">
        <ChestBody open={open} shut={!open} />
      </span>
    </button>
  );
}
