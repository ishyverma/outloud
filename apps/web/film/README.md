# The film

Pip's twenty seconds, drawn from the same vector as the site. Nothing is filmed or
generated elsewhere, so changing a word or a colour means running it again.

```sh
pnpm dev                                    # in another terminal, for Pip's voice
node apps/web/film/voice.mjs                # records the lines
node apps/web/film/render.mjs --at 4.5,8.6  # a few frames to look at
node apps/web/film/render.mjs               # all three films, about two minutes
node apps/web/film/pip-files.mjs            # Pip in every mood, as SVG files
```

`timeline.mjs` has every moment and every word. `scene.tsx` is the picture and
`sound.mjs` the sound. You need `ffmpeg`.

The site uses the wide and square films from `public/film`. `outloud-tall.mp4`, in this
folder, is for phones' video apps.

## The launch film

`launch` is a longer one, about everything Outloud does, told as a game with nine levels.
It uses recordings of the real site.

```sh
createdb outloud_film                                   # any empty Postgres database
export DATABASE_URL=postgres://.../outloud_film
node packages/db/src/migrate.ts && node apps/web/film/launch/seed.mjs
pnpm build && pnpm --filter @outloud/web exec next start -p 3101
for part in path code games end; do node apps/web/film/launch/clips.mjs clips $part; done
SITE=http://127.0.0.1:3101 node apps/web/film/voice.mjs launch
node apps/web/film/launch/render.mjs clips films        # wide and tall, about five minutes
```

The fonts are Bricolage Grotesque and Geist, both under the SIL Open Font License 1.1.
