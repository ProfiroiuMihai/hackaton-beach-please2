#!/bin/bash
# Makes 18 placeholder clips in ./demo-clips (needs ffmpeg). Replace with real footage later.
mkdir -p demo-clips && cd demo-clips
gen(){ ffmpeg -hide_banner -loglevel error -y -f lavfi -i "gradients=s=540x960:c0=${2}:c1=${3}:c2=${4}:n=3:speed=0.03:d=5:r=30" -vf "noise=alls=8:allf=t,vignette" -c:v libx264 -pix_fmt yuv420p -preset veryfast -crf 26 -movflags +faststart "${1}.mp4"; }
for n in 01 02 03 04 05 06 07 08; do gen apus-$n 0xff7a00 0xff2e63 0x5b2a86; done
for n in 01 02 03 04 05; do gen piramida-$n 0x00a3ff 0xf5d6a0 0x0066cc; done
for n in 01 02 03 04 05; do gen toast-$n 0x00c2a8 0xffe066 0x007a6a; done
