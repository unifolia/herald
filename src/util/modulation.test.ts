import { describe, expect, it } from "vitest";
import type { MidiCCFormData } from "../types";
import type { DriftConfig } from "./modulation";
import {
  createModulator,
  createWaveConfig,
  getDriftStep,
  getWaveStep,
  MODULATION_TICK_MS,
  MODULATORS,
} from "./modulation";

const ccForm = (value: number): MidiCCFormData => ({
  id: 1,
  midiChannel: 1,
  midiCC: 1,
  value,
  label: "Block",
  backgroundColor: "#aabbcc",
});

const driftConfig = (overrides: Partial<DriftConfig> = {}): DriftConfig => ({
  low: 45,
  high: 85,
  direction: 1,
  moveDelayMs: 500,
  nextMoveAt: 0,
  ...overrides,
});

const LATER = 1000;
const PAST_ANY_DELAY = 2000;

describe("getDriftStep", () => {
  it("steps by one toward the range instead of snapping to it", () => {
    expect(getDriftStep(ccForm(5), driftConfig(), LATER)).toBe(6);
  });

  it("steps down by one from above the range", () => {
    expect(getDriftStep(ccForm(127), driftConfig(), LATER)).toBe(126);
  });

  it("stops at the high wall and reverses direction", () => {
    const config = driftConfig({ direction: 1 });

    expect(getDriftStep(ccForm(84), config, LATER)).toBe(85);
    expect(config.direction).toBe(-1);
  });

  it("stops at the low wall and reverses direction", () => {
    const config = driftConfig({ direction: -1 });

    expect(getDriftStep(ccForm(46), config, LATER)).toBe(45);
    expect(config.direction).toBe(1);
  });

  it("takes exactly 40 single steps to walk from 5 back into range", () => {
    const config = driftConfig({ direction: 1 });
    let value = 5;
    let now = LATER;
    let steps = 0;

    while (value < config.low && steps < 200) {
      now += PAST_ANY_DELAY;
      value = getDriftStep(ccForm(value), config, now);
      steps++;
    }

    expect(value).toBe(45);
    expect(steps).toBe(40);
  });

  it("holds the current value until the next move is due", () => {
    const config = driftConfig({ nextMoveAt: 5000 });

    expect(getDriftStep(ccForm(60), config, LATER)).toBe(60);
  });

  it("holds the current value when the range has collapsed", () => {
    const config = driftConfig({ low: 60, high: 60 });

    expect(getDriftStep(ccForm(60), config, LATER)).toBe(60);
  });
});

const idealWaveValue = (
  config: ReturnType<typeof createWaveConfig>,
  now: number,
) =>
  (config.low + config.high) / 2 +
  ((config.high - config.low) / 2) *
    Math.sin(config.phase + (now / 1000) * config.angularVelocity);

describe("getWaveStep", () => {
  it.each([0, 1, 64, 126, 127])(
    "traces its sine across the full range from a start of %i",
    (start) => {
      for (let run = 0; run < 40; run++) {
        const config = createWaveConfig(start, 0);
        let value = start;
        let lowest = 127;
        let highest = 0;

        for (let now = 0; now <= 24_000; now += MODULATION_TICK_MS) {
          value = getWaveStep(ccForm(value), config, now);
          lowest = Math.min(lowest, value);
          highest = Math.max(highest, value);
          expect(Math.abs(value - idealWaveValue(config, now))).toBeLessThan(1);
        }

        expect([lowest, highest]).toEqual([config.low, config.high]);
      }
    },
  );

  it("glides back after a manual move instead of jumping", () => {
    const config = {
      low: 40,
      high: 80,
      angularVelocity: Math.PI / 5,
      phase: 0,
      startedAt: 0,
      steppedAt: 0,
    };

    expect(getWaveStep(ccForm(127), config, MODULATION_TICK_MS)).toBe(126);
  });
});

describe("createModulator", () => {
  it("sends one message for blocks that share a channel and CC", () => {
    const advance = createModulator(
      () => null,
      (form) => form.value + 1,
    );
    const forms = [
      { ...ccForm(10), id: 1 },
      { ...ccForm(10), id: 2 },
      { ...ccForm(30), id: 3, midiCC: 2 },
    ];

    expect(advance(forms, 0)).toEqual([
      { midiChannel: 1, midiCC: 1, value: 11 },
      { midiChannel: 1, midiCC: 2, value: 31 },
    ]);
  });

  it("sends nothing when no value changes", () => {
    const advance = createModulator(
      () => null,
      (form) => form.value,
    );

    expect(advance([ccForm(10)], 0)).toEqual([]);
  });

  it.each(["wave", "drift"] as const)("keeps %s inside the MIDI range", (mode) => {
    const advance = MODULATORS[mode]();
    let form = ccForm(126);

    for (let now = 0; now <= 60_000; now += MODULATION_TICK_MS) {
      const [message] = advance([form], now);
      if (message) form = { ...form, value: message.value };
      expect(form.value).toBeGreaterThanOrEqual(0);
      expect(form.value).toBeLessThanOrEqual(127);
    }
  });
});
