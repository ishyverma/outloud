'use client';
import { useEffect, useRef, useState } from 'react';
import { Sound } from './icons';

/** Plays silently while it is on screen. One press starts it again with sound. */
export function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const [loud, setLoud] = useState(false);
  useEffect(() => {
    const v = video.current;
    // Someone who asked for less motion gets the still and the play button.
    if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const watch = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) void v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.4 },
    );
    watch.observe(v);
    return () => watch.disconnect();
  }, []);
  return (
    <figure className="relative mt-24 overflow-hidden rounded-[2.25rem] bg-pip">
      <video
        ref={video}
        className="block aspect-square w-full object-cover sm:aspect-video"
        poster="/film/outloud.jpg"
        muted={!loud}
        loop={!loud}
        controls={loud}
        playsInline
        preload="none"
        aria-label="A short film: Pip gets loud, two people race to name a pattern, and Pip helps someone who is stuck."
      >
        <source src="/film/outloud-square.mp4" type="video/mp4" media="(max-width: 639px)" />
        <source src="/film/outloud.mp4" type="video/mp4" />
        <track
          kind="captions"
          src="/film/outloud.vtt"
          srcLang="en"
          label="English"
          default={loud}
        />
      </video>
      {!loud && (
        <button
          type="button"
          className="btn btn-white absolute right-4 bottom-4 h-11 px-5 sm:right-6 sm:bottom-6"
          onClick={() => {
            const v = video.current;
            if (!v) return;
            setLoud(true);
            v.muted = false;
            v.currentTime = 0;
            void v.play();
          }}
        >
          <Sound className="size-5" /> Play it out loud
        </button>
      )}
    </figure>
  );
}
