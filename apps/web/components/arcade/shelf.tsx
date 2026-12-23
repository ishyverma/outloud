import { TOYS } from '@/lib/arcade/quests';
import { Piece } from '../pieces';
import { Spinner, Toy } from './solid';

/** The toys from every chest so far. The ones still to come are only shadows. */
export function Shelf({ chests }: { chests: number }) {
  const rows = [TOYS.slice(0, 7), TOYS.slice(7)];
  return (
    <section id="shelf" className="mt-20 scroll-mt-6">
      <h2 className="text-[clamp(2.2rem,5vw,3.2rem)] leading-[0.92] font-extrabold tracking-[-0.035em]">
        Your shelf
      </h2>
      <p className="mt-2 max-w-[56ch] text-lg text-soft">
        {chests
          ? `${Math.min(chests, TOYS.length)} of ${TOYS.length} toys. Give one a push and it spins.`
          : 'Finish all three quests in a day and a chest opens. There is a toy inside.'}
      </p>
      <div className="mt-10 grid gap-10">
        {rows.map((row, r) => (
          <ul key={r ? 'low' : 'high'} className="grid grid-cols-4 items-end gap-y-9 sm:flex">
            {row.map(([piece, name], i) => {
              const n = r * 7 + i;
              const mine = n < chests;
              return (
                <li key={piece} className="spot grid flex-1 justify-items-center">
                  {mine ? (
                    <Spinner label={`Spin: ${name}`} className="w-16 sm:w-20">
                      <Toy name={piece} className="w-full" thick={1.5} />
                    </Spinner>
                  ) : (
                    <span className="missing block w-16 sm:w-20">
                      <Piece name={piece} className="w-full" />
                      <span className="sr-only">{name}, not found yet</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </section>
  );
}
