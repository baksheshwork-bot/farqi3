// Body tracking on its own thread, so drawing never waits for it.
// Loaded as a classic worker on purpose: MediaPipe fetches its wasm loader with importScripts.
let lm = null, ts = 0;

onmessage = async ({ data: m }) => {
  try {
    if (m.init) {
      const v = await import(m.lib + "/vision_bundle.mjs"), fs = await v.FilesetResolver.forVisionTasks(m.lib + "/wasm");
      lm = await v.PoseLandmarker.createFromOptions(fs, { ...m.init, baseOptions: { modelAssetPath: m.model, delegate: m.delegate } });
      const blank = new OffscreenCanvas(256, 256); blank.getContext("2d").fillRect(0, 0, 256, 256);
      lm.detectForVideo(blank, ++ts); // the first run compiles the shaders; do it before anyone is playing
      postMessage({ ready: true });
    } else if (m.players) {
      await lm.setOptions({ numPoses: m.players }); postMessage({ players: m.players });
    } else if (m.img) {
      ts = Math.max(ts + 1, Math.round(m.t)); // timestamps must strictly increase or the graph dies for good
      const { landmarks } = lm.detectForVideo(m.img, ts), out = new Float32Array(landmarks.length * 99); m.img.close();
      landmarks.forEach((p, i) => p.forEach((l, k) => out.set([l.x, l.y, l.visibility ?? 1], i * 99 + k * 3)));
      postMessage({ poses: out, t: m.t }, [out.buffer]);
    }
  } catch (e) { m.img?.close?.(); postMessage({ error: String(e?.message || e), init: !!m.init }); }
};
