export interface MelodyNote {
  step: number;
  midi: number;
  dur: number;
}

export interface ThemeBar {
  bass: number[];
  comp: number[];
  melody: MelodyNote[];
}

export interface ThemeDef {
  id: 'morning' | 'daytime' | 'evening';
  bpm: number;
  stepsPerBar: number;
  swingRatio: number; // 0.5 = straight, 0.62 = lush jazz swing
  bars: ThemeBar[];
}

// Theme A — Title & Morning Prep Waltz (F Major, 3/4, 104 BPM, 6 eighth-note steps/bar)
export const MORNING_THEME: ThemeDef = {
  id: 'morning',
  bpm: 104,
  stepsPerBar: 6,
  swingRatio: 0.53,
  bars: [
    { bass: [41], comp: [57, 60, 64, 67], melody: [{ step: 0, midi: 72, dur: 2 }, { step: 2, midi: 76, dur: 1 }, { step: 3, midi: 81, dur: 2 }, { step: 5, midi: 79, dur: 1 }] },
    { bass: [38], comp: [53, 57, 60, 64], melody: [{ step: 0, midi: 77, dur: 3 }, { step: 3, midi: 76, dur: 1 }, { step: 4, midi: 74, dur: 2 }] },
    { bass: [43], comp: [53, 57, 58, 62], melody: [{ step: 0, midi: 69, dur: 2 }, { step: 2, midi: 70, dur: 1 }, { step: 3, midi: 74, dur: 2 }, { step: 5, midi: 77, dur: 1 }] },
    { bass: [48], comp: [52, 57, 58, 62], melody: [{ step: 0, midi: 76, dur: 4 }, { step: 4, midi: 74, dur: 2 }] },
    { bass: [45], comp: [55, 60, 64], melody: [{ step: 0, midi: 72, dur: 2 }, { step: 2, midi: 76, dur: 1 }, { step: 3, midi: 79, dur: 2 }, { step: 5, midi: 76, dur: 1 }] },
    { bass: [50], comp: [54, 60, 64, 69], melody: [{ step: 0, midi: 78, dur: 3 }, { step: 3, midi: 76, dur: 1 }, { step: 4, midi: 74, dur: 2 }] },
    { bass: [43], comp: [53, 58, 62, 69], melody: [{ step: 0, midi: 74, dur: 2 }, { step: 2, midi: 72, dur: 1 }, { step: 3, midi: 70, dur: 2 }, { step: 5, midi: 69, dur: 1 }] },
    { bass: [48], comp: [52, 58, 62, 67], melody: [{ step: 0, midi: 67, dur: 4 }, { step: 4, midi: 84, dur: 1 }, { step: 5, midi: 79, dur: 1 }] },
    { bass: [46], comp: [57, 62, 65], melody: [{ step: 0, midi: 74, dur: 2 }, { step: 2, midi: 77, dur: 1 }, { step: 3, midi: 81, dur: 2 }, { step: 5, midi: 79, dur: 1 }] },
    { bass: [46], comp: [55, 61, 65], melody: [{ step: 0, midi: 77, dur: 3 }, { step: 3, midi: 79, dur: 1 }, { step: 4, midi: 77, dur: 2 }] },
    { bass: [45], comp: [55, 60, 64], melody: [{ step: 0, midi: 76, dur: 2 }, { step: 2, midi: 72, dur: 1 }, { step: 3, midi: 69, dur: 2 }, { step: 5, midi: 72, dur: 1 }] },
    { bass: [50], comp: [53, 57, 60, 64], melody: [{ step: 0, midi: 76, dur: 3 }, { step: 3, midi: 74, dur: 3 }] },
    { bass: [43], comp: [53, 57, 58, 62], melody: [{ step: 0, midi: 69, dur: 2 }, { step: 2, midi: 70, dur: 1 }, { step: 3, midi: 72, dur: 2 }, { step: 5, midi: 74, dur: 1 }] },
    { bass: [48], comp: [52, 57, 58, 62], melody: [{ step: 0, midi: 81, dur: 2 }, { step: 2, midi: 79, dur: 2 }, { step: 4, midi: 76, dur: 2 }] },
    { bass: [41], comp: [57, 60, 64, 67], melody: [{ step: 0, midi: 77, dur: 5 }] },
    { bass: [43, 48], comp: [52, 58, 62], melody: [{ step: 4, midi: 67, dur: 1 }, { step: 5, midi: 69, dur: 1 }] },
  ],
};

// Theme B — Daytime Bistro Bossa-Jazz (C Major, 4/4, 118 BPM, 8 eighth-note steps/bar)
export const DAYTIME_THEME: ThemeDef = {
  id: 'daytime',
  bpm: 118,
  stepsPerBar: 8,
  swingRatio: 0.54,
  bars: [
    { bass: [36, 43], comp: [52, 55, 59, 62], melody: [{ step: 0, midi: 76, dur: 2 }, { step: 2, midi: 79, dur: 1 }, { step: 3, midi: 83, dur: 2 }, { step: 5, midi: 79, dur: 2 }, { step: 7, midi: 76, dur: 1 }] },
    { bass: [45, 40], comp: [55, 61, 66], melody: [{ step: 0, midi: 79, dur: 2 }, { step: 2, midi: 78, dur: 1 }, { step: 3, midi: 76, dur: 2 }, { step: 5, midi: 73, dur: 2 }, { step: 7, midi: 76, dur: 1 }] },
    { bass: [38, 45], comp: [53, 57, 60, 64], melody: [{ step: 0, midi: 77, dur: 2 }, { step: 2, midi: 81, dur: 1 }, { step: 3, midi: 79, dur: 1 }, { step: 4, midi: 77, dur: 1 }, { step: 5, midi: 76, dur: 2 }, { step: 7, midi: 74, dur: 1 }] },
    { bass: [43, 38], comp: [53, 59, 64, 69], melody: [{ step: 0, midi: 76, dur: 3 }, { step: 3, midi: 74, dur: 1 }, { step: 4, midi: 71, dur: 2 }, { step: 6, midi: 74, dur: 2 }] },
    { bass: [40, 47], comp: [55, 59, 62, 67], melody: [{ step: 0, midi: 79, dur: 2 }, { step: 2, midi: 76, dur: 1 }, { step: 3, midi: 74, dur: 1 }, { step: 4, midi: 71, dur: 1 }, { step: 5, midi: 74, dur: 2 }, { step: 7, midi: 76, dur: 1 }] },
    { bass: [45, 40], comp: [55, 59, 61, 64], melody: [{ step: 0, midi: 79, dur: 2 }, { step: 2, midi: 76, dur: 1 }, { step: 3, midi: 73, dur: 2 }, { step: 5, midi: 71, dur: 1 }, { step: 6, midi: 73, dur: 1 }, { step: 7, midi: 76, dur: 1 }] },
    { bass: [38, 45], comp: [53, 57, 60, 64], melody: [{ step: 0, midi: 77, dur: 2 }, { step: 2, midi: 76, dur: 1 }, { step: 3, midi: 74, dur: 1 }, { step: 4, midi: 72, dur: 1 }, { step: 5, midi: 69, dur: 2 }, { step: 7, midi: 72, dur: 1 }] },
    { bass: [43, 38], comp: [53, 59, 63], melody: [{ step: 0, midi: 74, dur: 3 }, { step: 3, midi: 76, dur: 1 }, { step: 4, midi: 75, dur: 2 }, { step: 6, midi: 76, dur: 1 }, { step: 7, midi: 79, dur: 1 }] },
    { bass: [41, 48], comp: [57, 60, 64, 67], melody: [{ step: 0, midi: 81, dur: 2 }, { step: 2, midi: 79, dur: 1 }, { step: 3, midi: 76, dur: 1 }, { step: 4, midi: 72, dur: 1 }, { step: 5, midi: 76, dur: 2 }, { step: 7, midi: 79, dur: 1 }] },
    { bass: [41, 48], comp: [56, 60, 62, 67], melody: [{ step: 0, midi: 80, dur: 2 }, { step: 2, midi: 79, dur: 1 }, { step: 3, midi: 77, dur: 2 }, { step: 5, midi: 74, dur: 2 }, { step: 7, midi: 77, dur: 1 }] },
    { bass: [40, 47], comp: [55, 59, 62, 67], melody: [{ step: 0, midi: 79, dur: 2 }, { step: 2, midi: 76, dur: 1 }, { step: 3, midi: 74, dur: 2 }, { step: 5, midi: 71, dur: 2 }, { step: 7, midi: 74, dur: 1 }] },
    { bass: [39, 46], comp: [54, 57, 60, 63], melody: [{ step: 0, midi: 75, dur: 2 }, { step: 2, midi: 72, dur: 1 }, { step: 3, midi: 69, dur: 2 }, { step: 5, midi: 72, dur: 1 }, { step: 6, midi: 75, dur: 2 }] },
    { bass: [38, 45], comp: [53, 57, 60, 64], melody: [{ step: 0, midi: 79, dur: 1 }, { step: 1, midi: 77, dur: 1 }, { step: 2, midi: 76, dur: 1 }, { step: 3, midi: 74, dur: 1 }, { step: 4, midi: 72, dur: 2 }, { step: 6, midi: 69, dur: 2 }] },
    { bass: [43, 38], comp: [53, 59, 64], melody: [{ step: 0, midi: 76, dur: 2 }, { step: 2, midi: 74, dur: 1 }, { step: 3, midi: 71, dur: 1 }, { step: 4, midi: 67, dur: 1 }, { step: 5, midi: 69, dur: 1 }, { step: 6, midi: 71, dur: 1 }, { step: 7, midi: 74, dur: 1 }] },
    { bass: [36, 45], comp: [52, 55, 59, 62], melody: [{ step: 0, midi: 72, dur: 4 }, { step: 4, midi: 76, dur: 2 }, { step: 6, midi: 73, dur: 2 }] },
    { bass: [38, 43], comp: [53, 59, 64], melody: [{ step: 0, midi: 74, dur: 2 }, { step: 2, midi: 77, dur: 2 }, { step: 4, midi: 76, dur: 2 }, { step: 6, midi: 74, dur: 2 }] },
  ],
};

// Theme C — Evening Candlelit Jazz Ballad (G Major, 4/4 Swing, 92 BPM, 8 eighth-note steps/bar)
export const EVENING_THEME: ThemeDef = {
  id: 'evening',
  bpm: 92,
  stepsPerBar: 8,
  swingRatio: 0.62,
  bars: [
    { bass: [43, 47, 50, 52], comp: [54, 57, 59, 62], melody: [{ step: 0, midi: 71, dur: 2 }, { step: 2, midi: 74, dur: 1 }, { step: 3, midi: 78, dur: 3 }, { step: 6, midi: 81, dur: 2 }] },
    { bass: [40, 43, 47, 50], comp: [54, 55, 59, 62], melody: [{ step: 0, midi: 79, dur: 4 }, { step: 4, midi: 78, dur: 2 }, { step: 6, midi: 74, dur: 2 }] },
    { bass: [45, 48, 52, 51], comp: [55, 59, 60, 64], melody: [{ step: 0, midi: 76, dur: 3 }, { step: 3, midi: 72, dur: 1 }, { step: 4, midi: 71, dur: 2 }, { step: 6, midi: 67, dur: 2 }] },
    { bass: [38, 42, 45, 44], comp: [54, 59, 60, 64], melody: [{ step: 0, midi: 71, dur: 5 }, { step: 5, midi: 69, dur: 3 }] },
    { bass: [47, 50, 54, 53], comp: [57, 62, 66], melody: [{ step: 0, midi: 69, dur: 2 }, { step: 2, midi: 74, dur: 2 }, { step: 4, midi: 78, dur: 3 }, { step: 7, midi: 76, dur: 1 }] },
    { bass: [40, 44, 47, 46], comp: [56, 62, 66], melody: [{ step: 0, midi: 74, dur: 3 }, { step: 3, midi: 71, dur: 1 }, { step: 4, midi: 68, dur: 2 }, { step: 6, midi: 71, dur: 2 }] },
    { bass: [45, 43, 42, 40], comp: [55, 60, 62, 64], melody: [{ step: 0, midi: 74, dur: 3 }, { step: 3, midi: 72, dur: 1 }, { step: 4, midi: 71, dur: 2 }, { step: 6, midi: 69, dur: 2 }] },
    { bass: [38, 45, 48, 47], comp: [54, 59, 60], melody: [{ step: 0, midi: 67, dur: 4 }, { step: 4, midi: 66, dur: 2 }, { step: 6, midi: 71, dur: 2 }] },
    { bass: [48, 43, 40, 43], comp: [52, 55, 59, 62], melody: [{ step: 0, midi: 74, dur: 3 }, { step: 3, midi: 76, dur: 1 }, { step: 4, midi: 79, dur: 2 }, { step: 6, midi: 76, dur: 2 }] },
    { bass: [48, 51, 55, 48], comp: [51, 55, 58, 62], melody: [{ step: 0, midi: 74, dur: 3 }, { step: 3, midi: 75, dur: 1 }, { step: 4, midi: 79, dur: 3 }, { step: 7, midi: 77, dur: 1 }] },
    { bass: [47, 42, 45, 47], comp: [57, 62, 66], melody: [{ step: 0, midi: 78, dur: 3 }, { step: 3, midi: 74, dur: 1 }, { step: 4, midi: 71, dur: 2 }, { step: 6, midi: 69, dur: 2 }] },
    { bass: [40, 47, 44, 46], comp: [56, 60, 62, 66], melody: [{ step: 0, midi: 72, dur: 3 }, { step: 3, midi: 71, dur: 1 }, { step: 4, midi: 68, dur: 2 }, { step: 6, midi: 64, dur: 2 }] },
    { bass: [45, 40, 43, 45], comp: [55, 59, 60, 64], melody: [{ step: 0, midi: 71, dur: 2 }, { step: 2, midi: 72, dur: 2 }, { step: 4, midi: 76, dur: 2 }, { step: 6, midi: 79, dur: 2 }] },
    { bass: [44, 39, 42, 44], comp: [54, 60, 65, 70], melody: [{ step: 0, midi: 77, dur: 3 }, { step: 3, midi: 75, dur: 1 }, { step: 4, midi: 72, dur: 2 }, { step: 6, midi: 70, dur: 2 }] },
    { bass: [43, 38, 47, 40], comp: [54, 57, 59, 62], melody: [{ step: 0, midi: 69, dur: 2 }, { step: 2, midi: 71, dur: 6 }] },
    { bass: [45, 48, 38, 42], comp: [54, 59, 60], melody: [{ step: 4, midi: 67, dur: 2 }, { step: 6, midi: 69, dur: 2 }] },
  ],
};
