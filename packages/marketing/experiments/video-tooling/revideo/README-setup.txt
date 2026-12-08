public/ is gitignored. Recreate it before `npx tsx render.ts`:
  ffmpeg -ss 10 -t 4.2 -i <30fps CFR proxy of the r3 capture> -c:v libx264 -crf 16 -g 15 -an public/segment.mp4
  cp ../../../../render/assets/fonts/InstrumentSerif-Regular.ttf public/
