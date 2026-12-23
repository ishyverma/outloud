import { Piece } from './pieces';
import { Pip } from './pip';
import { Seen } from './seen';
import { ToyPit } from './toy-pit';

/** The whole idea in two lines. The second one is louder. */
export function Loud() {
  return (
    <Seen className="loud relative mt-24 overflow-hidden rounded-[2.25rem] bg-sky text-ink">
      <ToyPit
        pieces={[
          ['stack', 88, 9, 4.6, 10],
          ['coin', 73, 17, 3.2, -14],
          ['hash', 93, 38, 3.6, 16],
          ['star', 64, 6, 2.4, 12],
          ['tree', 80, 33, 4, -8],
          ['braces', 53, 14, 3.4, -10],
          ['bolt', 69, 40, 2.6, 14],
        ]}
        className="max-md:hidden"
      />
      <h2 className="relative px-7 pt-10 pb-40 font-extrabold tracking-[-0.045em] sm:px-12 sm:pt-14 md:pb-14">
        <span className="sr-only">Practising alone is quiet. So we made it loud.</span>
        <span aria-hidden="true">
          <span className="block text-[clamp(1.9rem,4.4vw,3.4rem)] leading-[0.98] text-ink/55">
            Practising alone
            <br />
            is qu
            <Piece name="mic" className="-mx-[0.08em] inline-block! size-[0.86em] align-[-0.1em]" />
            et.
          </span>
          <span className="mt-6 block text-[clamp(2.2rem,5vw,4rem)] leading-none text-pip">
            So we made it
          </span>
          <span className="flex items-end text-[clamp(6.4rem,21vw,17rem)] leading-[0.8] text-pip">
            <span className="shout [--i:0]">l</span>
            <span className="shout mx-[0.02em] [--i:1]">
              <Piece name="speaker" className="size-[0.56em]" />
            </span>
            <span className="shout [--i:2]">u</span>
            <span className="shout [--i:3]">d</span>
            <span className="shout [--i:4]">!</span>
          </span>
        </span>
      </h2>
      <Pip
        mood="cheer"
        mic
        look={-0.6}
        className="absolute! -right-4 -bottom-14 size-56 sm:right-4 md:-bottom-16 md:size-[22rem] lg:right-10 lg:size-[26rem]"
      />
    </Seen>
  );
}
