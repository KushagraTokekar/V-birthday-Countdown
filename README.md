# A Sky Full of Memories — Vanshika Raghuvanshi

An interactive, cinematic birthday countdown experience built with **React**, **Vite**, **TypeScript**, **HTML5 Canvas**, **SVG**, and **GSAP**.

## Customizing Your Photographs, Messages, and Music

Everything personal is centralized in [`src/config/birthdayConfig.ts`](src/config/birthdayConfig.ts) and [`public/assets/`](public/assets):

1. **Main Background Photograph**
   - Replace `public/assets/background/main-memory.png` with your favorite photograph together (or update `media.mainBackgroundPhoto` in `birthdayConfig.ts`).
   - The **Blueprint-to-Photograph Reconstruction** automatically generates a matching Sobel architectural blueprint directly from your main photograph—and also supports a custom blueprint file at `public/assets/blueprint/main-memory-blueprint.png`.

2. **Floating Polaroid Memories**
   - Replace `public/assets/memories/memory-1.png` through `memory-6.png` (or add more entries to `media.floatingPhotos` in `birthdayConfig.ts`) and customize each photo's `caption` and `dateLabel`.

3. **Ambient Music**
   - Replace `public/assets/audio/ambient-dream.wav` with any `.mp3` or `.wav` instrumental track and update `audio.src` and `audio.trackTitle` in `birthdayConfig.ts`.

4. **Emotional & Birthday Messages**
   - Edit `intro`, `emotionalMessages`, and `celebration` inside `src/config/birthdayConfig.ts`.

## Development

```bash
npm install
npm run dev
npm run build
```

## Deploying to Vercel

This project includes [`vercel.json`](vercel.json) configured for Vite static builds (`dist`).

- **Option 1 (GitHub + Vercel Dashboard)**: Push this repository to GitHub, import it in Vercel (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`), and deploy.
- **Option 2 (Vercel CLI)**: Run `npx vercel --prod` from the project root.
