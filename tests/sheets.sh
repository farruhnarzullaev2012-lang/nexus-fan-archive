#!/usr/bin/env bash
# Tiles the nine chapter screenshots of each viewport into one contact sheet.
set -e
cd "$(dirname "$0")/shots"
for t in d m u; do
  case $t in d) S=800:450;; m) S=300:650;; u) S=860:360;; esac
  inputs=(); filter=""; i=0
  for f in "$t"-*.png; do
    inputs+=(-i "$f"); filter+="[$i]scale=$S[a$i];"; i=$((i + 1))
  done
  ffmpeg -loglevel error -y "${inputs[@]}" -filter_complex "${filter}[a0][a1][a2][a3][a4][a5][a6][a7][a8]xstack=inputs=9:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0|0_h0+h1|w0_h0+h1|w0+w1_h0+h1" -frames:v 1 "sheet-$t.png"
done
ls -la sheet-*.png
