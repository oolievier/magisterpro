#!/usr/bin/env bash
# Render de promotievideo vanuit de store-assets.
# Vereist ffmpeg met libx264 en libvpx-vp9 (bijv. ffmpeg-static).
set -euo pipefail

FF="${FF:-ffmpeg}"
BASE="$(cd "$(dirname "$0")/.." && pwd)/store"
S="$BASE/screenshots"

"$FF" -y \
  -loop 1 -framerate 30 -t 2.5 -i "$BASE/promo-tile.png" \
  -loop 1 -framerate 30 -t 3.5 -i "$S/01-sessie-overdracht.png" \
  -loop 1 -framerate 30 -t 3.5 -i "$S/02-sleepbare-m-knop.png" \
  -loop 1 -framerate 30 -t 3.5 -i "$S/03-super-rooster.png" \
  -loop 1 -framerate 30 -t 3.5 -i "$S/04-cijferstudio-pro.png" \
  -loop 1 -framerate 30 -t 3.5 -i "$S/05-command-center.png" \
  -loop 1 -framerate 30 -t 3.5 -i "$BASE/marquee-tile.png" \
  -filter_complex "
    [0:v]scale=1280:800:force_original_aspect_ratio=decrease,pad=1280:800:(ow-iw)/2:(oh-ih)/2:color=0x0a0a10,setsar=1,trim=duration=2.5,setpts=N/(30*TB),fps=30[v0];
    [1:v]scale=1280:800:force_original_aspect_ratio=decrease,pad=1280:800:(ow-iw)/2:(oh-ih)/2:color=0x0a0a10,setsar=1,trim=duration=3.5,setpts=N/(30*TB),fps=30[v1];
    [2:v]scale=1280:800:force_original_aspect_ratio=decrease,pad=1280:800:(ow-iw)/2:(oh-ih)/2:color=0x0a0a10,setsar=1,trim=duration=3.5,setpts=N/(30*TB),fps=30[v2];
    [3:v]scale=1280:800:force_original_aspect_ratio=decrease,pad=1280:800:(ow-iw)/2:(oh-ih)/2:color=0x0a0a10,setsar=1,trim=duration=3.5,setpts=N/(30*TB),fps=30[v3];
    [4:v]scale=1280:800:force_original_aspect_ratio=decrease,pad=1280:800:(ow-iw)/2:(oh-ih)/2:color=0x0a0a10,setsar=1,trim=duration=3.5,setpts=N/(30*TB),fps=30[v4];
    [5:v]scale=1280:800:force_original_aspect_ratio=decrease,pad=1280:800:(ow-iw)/2:(oh-ih)/2:color=0x0a0a10,setsar=1,trim=duration=3.5,setpts=N/(30*TB),fps=30[v5];
    [6:v]scale=1280:800:force_original_aspect_ratio=decrease,pad=1280:800:(ow-iw)/2:(oh-ih)/2:color=0x0a0a10,setsar=1,trim=duration=3.5,setpts=N/(30*TB),fps=30[v6];
    [v0][v1]xfade=transition=fade:duration=0.6:offset=1.9[x1];
    [x1][v2]xfade=transition=fade:duration=0.6:offset=4.8[x2];
    [x2][v3]xfade=transition=fade:duration=0.6:offset=7.7[x3];
    [x3][v4]xfade=transition=fade:duration=0.6:offset=10.6[x4];
    [x4][v5]xfade=transition=fade:duration=0.6:offset=13.5[x5];
    [x5][v6]xfade=transition=fade:duration=0.6:offset=16.4[x6];
    [x6]format=yuv420p[out]
  " \
  -map "[out]" -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart -an \
  "$BASE/magisterpro-promo.mp4"

"$FF" -y -i "$BASE/magisterpro-promo.mp4" \
  -c:v libvpx-vp9 -b:v 0 -crf 34 -row-mt 1 -pix_fmt yuv420p \
  "$BASE/magisterpro-promo.webm"

echo "Klaar: $BASE/magisterpro-promo.mp4 en $BASE/magisterpro-promo.webm"
