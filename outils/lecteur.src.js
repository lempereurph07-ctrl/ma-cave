// Source de vendor/lecture/lecteur.js (lecture du texte d'une photo, dans un fil séparé).
// Construit avec : esbuild lecteur.src.js --bundle --minify --format=esm --alias:onnxruntime-web=onnxruntime-web/wasm
import { PaddleOcrService } from 'ppu-paddle-ocr/web';
import * as ort from 'onnxruntime-web';
const ici = (f) => new URL(f, self.location.href).href;
ort.env.wasm.wasmPaths = { mjs: ici('ort-wasm-simd-threaded.mjs'), wasm: ici('ort-wasm-simd-threaded.wasm') };
ort.env.wasm.numThreads = 1;
let service;
const demarrer = () => service ??= (async () => {
  const s = new PaddleOcrService({
    model: { detection: ici('detection.onnx'), recognition: ici('reconnaissance.onnx'), charactersDictionary: ici('caracteres.txt') },
    recognition: { strategy: 'per-box' }, session: { executionProviders: ['wasm'], graphOptimizationLevel: 'all' },
  });
  await s.initialize();
  return s;
})().catch((e) => { service = null; throw e; });
self.onmessage = async ({ data: { id, photo } }) => {
  try {
    const s = await demarrer();
    if (!photo) return self.postMessage({ id, lignes: [] });
    const r = await s.recognize(photo, { flatten: true, noCache: true });
    self.postMessage({ id, lignes: r.results.map(({ text, box, confidence }) => ({ t: text, x: box.x, y: box.y, l: box.width, h: box.height, c: confidence })) });
  } catch (e) { self.postMessage({ id, erreur: String(e?.message || e) }); }
};
