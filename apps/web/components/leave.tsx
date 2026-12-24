'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { sounds } from '@/lib/sounds';
import { Pip } from './pip';

/** transitions.dev: modal. Asks once before a half-finished game is thrown away. */
export function Leave({ to, begun, left }: { to: string; begun: boolean; left: number }) {
  const router = useRouter();
  const box = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<'shut' | 'open' | 'closing'>('shut');
  const shut = () => {
    setState('closing');
    const close =
      Number.parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--modal-close-dur'),
      ) || 150;
    setTimeout(() => {
      box.current?.close();
      setState('shut');
    }, close);
  };
  return (
    <>
      <button
        type="button"
        aria-label="Leave the game"
        className="link -m-2 p-2 text-xl"
        onClick={() => {
          if (!begun) return router.push(to);
          box.current?.showModal();
          sounds.leave();
          requestAnimationFrame(() => setState('open'));
        }}
      >
        ✕
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Escape already closes it, through onCancel */}
      <dialog
        ref={box}
        aria-labelledby="leave-title"
        onCancel={(e) => {
          e.preventDefault();
          shut();
        }}
        onClick={(e) => e.target === box.current && shut()}
        className="fade-back m-auto w-[min(24rem,calc(100vw-2rem))] overflow-visible bg-transparent"
        data-on={state === 'open' || undefined}
      >
        <div
          className={`t-modal rounded-[1.75rem] border-2 border-line bg-bg px-6 pb-6 text-center text-text ${state === 'open' ? 'is-open' : state === 'closing' ? 'is-closing' : ''}`}
        >
          <Pip mood="caring" className="mx-auto -mt-20 size-44" />
          <h2 id="leave-title" className="-mt-2 text-2xl">
            Wait, don't go!
          </h2>
          <p className="mt-1.5 text-soft">
            {left === 1 ? 'Only one more to go.' : `Only ${left} more to go.`} If you leave now,
            this game won't count.
          </p>
          <button
            type="button"
            className="btn btn-pip mt-5 h-13 w-full rounded-2xl text-base"
            onClick={shut}
          >
            Keep playing
          </button>
          <button
            type="button"
            className="mt-3 h-11 w-full rounded-2xl font-semibold text-bad"
            onClick={() => router.push(to)}
          >
            Leave
          </button>
        </div>
      </dialog>
    </>
  );
}
