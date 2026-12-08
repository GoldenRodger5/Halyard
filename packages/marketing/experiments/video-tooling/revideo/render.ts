import { renderVideo } from '@revideo/renderer';
const t0 = Date.now();
const file = await renderVideo({ projectFile: './src/project.ts', settings: { outFile: 'revideo-fit-886x1920.mp4', outDir: '../out', logProgress: true, workers: 1, puppeteer: { headless: 'shell', args: ['--no-sandbox', '--disable-gpu-sandbox'], protocolTimeout: 600000 } } });
console.log(JSON.stringify({ file, seconds: (Date.now() - t0) / 1000 }));
