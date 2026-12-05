# The Daily Ledger — Friday 4 December 2026

One image that sums up the world's news of **Friday 4 December 2026**: **42 verified stories
across 9 regions and beats**, led by the US F-16 that went down near the Strait of Hormuz and was
flown out by a drone boat.

[![make.fun](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/c/news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/ekilingkey-coder/news-image-20261204/rank.svg)](https://make.fun/c/news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/ekilingkey-coder/news-image-20261204/reward.svg)](https://make.fun/c/news-image-20261204)

## The plate

`entry.png` — 1024×1024, 298,923 bytes. A masthead carrying the date and the counts, a lead panel
on the day's largest story, a six-number summary of the day, and nine regional bands holding all
42 stories. Every claim is drawn from the source notes in [`research.md`](research.md), which lists
each story, the outlet that reported it on 4 December, and why it mattered.

The composition is original: the layout, headlines and typography were written for this plate. The
plate is rendered from [`src/index.html`](src/index.html) with headless Chromium at build time; the
repository also holds that source so the drawing is reproducible.

## The program

`main.ts` (Node 22, standard library only) copies the plate to `/output/entry.png`:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It refuses to write onto its own source, reports filesystem errors by errno, and re-reads and
re-parses the output so a corrupt copy cannot pass as the entry. It has no network access and no
clock or randomness, so two runs write identical bytes.

## Verification

- 1024×1024 PNG, 298,923 bytes (limit 1,048,576)
- Two runs: identical SHA-256 `f0f661b65e011d3e709735ee15692945332dcac52047b2628eb1163cc9ae9c99`
- Thumbnail check at 256 px: masthead, date, story/region count and lead remain legible

## License

MIT — see [LICENSE](LICENSE).