# Self-hosted fonts

The app builds and renders without a network connection. These are the only
weights and styles the UI uses, latin subset, normal style:

| File | Family | Weight |
| --- | --- | --- |
| `barlow-condensed-600.woff2` | Barlow Condensed | 600 |
| `barlow-condensed-700.woff2` | Barlow Condensed | 700 |
| `barlow-condensed-800.woff2` | Barlow Condensed | 800 |
| `hanken-grotesk-400.woff2` | Hanken Grotesk | 400 |
| `hanken-grotesk-600.woff2` | Hanken Grotesk | 600 |
| `hanken-grotesk-700.woff2` | Hanken Grotesk | 700 |

They were downloaded from the Fontsource CDN, which republishes the official
Google Fonts files:

- `https://cdn.jsdelivr.net/fontsource/fonts/barlow-condensed@latest/latin-<weight>-normal.woff2`
- `https://cdn.jsdelivr.net/fontsource/fonts/hanken-grotesk@latest/latin-<weight>-normal.woff2`

Both families are licensed under the SIL Open Font License 1.1. The full
licence texts are `OFL-barlow-condensed.txt` and `OFL-hanken-grotesk.txt` in
this directory.

`src/app/layout.tsx` loads them with `next/font/local`, so no request is made
to `fonts.googleapis.com` or `fonts.gstatic.com` at build or runtime.
