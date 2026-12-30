export interface SharedDspResources {
  whiteNoise: AudioBuffer;
  pinkNoise: AudioBuffer;
  cafeReverbIR: AudioBuffer;
  accordionWave: PeriodicWave;
  nylonWave: PeriodicWave;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createSharedDsp(ctx: AudioContext): SharedDspResources {
  const sr = ctx.sampleRate;
  const noiseLen = sr * 2;

  // White noise
  const whiteNoise = ctx.createBuffer(1, noiseLen, sr);
  const wData = whiteNoise.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) wData[i] = Math.random() * 2 - 1;

  // Paul Kellet 7-pole pink noise (warm & natural)
  const pinkNoise = ctx.createBuffer(1, noiseLen, sr);
  const pData = pinkNoise.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < noiseLen; i++) {
    const w = wData[i];
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168980;
    pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.08;
    b6 = w * 0.115926;
  }

  // Warm wooden café stereo convolver IR (1.35s)
  const irDur = 1.35;
  const irLen = Math.floor(sr * irDur);
  const cafeReverbIR = ctx.createBuffer(2, irLen, sr);
  const tapsMs = [11, 19, 27, 36, 44, 58];
  for (let ch = 0; ch < 2; ch++) {
    const buf = cafeReverbIR.getChannelData(ch);
    tapsMs.forEach((ms, i) => {
      const idx = Math.floor((ms / 1000) * sr);
      if (idx < irLen) buf[idx] += (i % 2 === ch ? 1 : -0.6) * (0.34 - i * 0.04);
    });
    let lp = 0;
    for (let i = 0; i < irLen; i++) {
      const t = i / irLen;
      const env = Math.pow(1 - t, 2.7);
      const raw = (Math.random() * 2 - 1) * env * 0.35;
      lp = lp * 0.72 + raw * 0.28; // Darker warm wooden tail
      buf[i] += lp;
    }
  }

  // Band-limited warm French Accordion PeriodicWave
  const accReal = new Float32Array(9);
  const accImag = new Float32Array([0, 1.0, 0.52, 0.36, 0.2, 0.12, 0.07, 0.03, 0.0]);
  const accordionWave = ctx.createPeriodicWave(accReal, accImag, { disableNormalization: false });

  // Warm Nylon Café Guitar PeriodicWave
  const gtrReal = new Float32Array(7);
  const gtrImag = new Float32Array([0, 1.0, 0.58, 0.28, 0.11, 0.05, 0.0]);
  const nylonWave = ctx.createPeriodicWave(gtrReal, gtrImag, { disableNormalization: false });

  return { whiteNoise, pinkNoise, cafeReverbIR, accordionWave, nylonWave };
}
