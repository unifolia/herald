import { describe, expect, it } from "vitest";
import type { MidiCCFormData } from "../types";
import {
  alignSharedCCs,
  applyCCValues,
  getSharedMidiChannel,
  reconcileOrder,
  sortByOrder,
} from "./blocks";

const ccForm = (
  overrides: Partial<MidiCCFormData> & { id: number },
): MidiCCFormData => ({
  midiChannel: 1,
  midiCC: 1,
  value: 10,
  label: "Block",
  backgroundColor: "#aabbcc",
  ...overrides,
});

const state = (inputs: MidiCCFormData[]) => ({ name: "Rig", inputs });

const message = (midiChannel: number, midiCC: number, value: number) => ({
  midiChannel,
  midiCC,
  value,
});

describe("applyCCValues", () => {
  it("returns the previous state by identity when no block matches the CC", () => {
    const prev = state([ccForm({ id: 1 })]);

    expect(applyCCValues(prev, [message(1, 2, 50)])).toBe(prev);
  });

  it("returns the previous state by identity when no block matches the channel", () => {
    const prev = state([ccForm({ id: 1 })]);

    expect(applyCCValues(prev, [message(2, 1, 50)])).toBe(prev);
  });

  it("returns the previous state by identity when the block already holds the value", () => {
    const prev = state([ccForm({ id: 1, value: 50 })]);

    expect(applyCCValues(prev, [message(1, 1, 50)])).toBe(prev);
  });

  it("returns a new state when a matching block's value differs", () => {
    const prev = state([ccForm({ id: 1, value: 10 })]);
    const next = applyCCValues(prev, [message(1, 1, 50)]);

    expect(next).not.toBe(prev);
    expect(next.inputs[0].value).toBe(50);
  });

  it("preserves the object identity of blocks it did not touch", () => {
    const prev = state([
      ccForm({ id: 1, midiCC: 1 }),
      ccForm({ id: 2, midiCC: 2 }),
    ]);
    const next = applyCCValues(prev, [message(1, 1, 50)]);

    expect(next.inputs[0]).not.toBe(prev.inputs[0]);
    expect(next.inputs[1]).toBe(prev.inputs[1]);
  });

  it("does not update the same CC on a different channel", () => {
    const prev = state([
      ccForm({ id: 1, midiChannel: 1, midiCC: 7 }),
      ccForm({ id: 2, midiChannel: 2, midiCC: 7 }),
    ]);
    const next = applyCCValues(prev, [message(2, 7, 90)]);

    expect(next.inputs[0]).toBe(prev.inputs[0]);
    expect(next.inputs[1].value).toBe(90);
  });

  it("updates every block bound to the same channel and CC, then bails on re-apply", () => {
    const prev = state([
      ccForm({ id: 1, midiChannel: 3, midiCC: 7 }),
      ccForm({ id: 2, midiChannel: 3, midiCC: 7 }),
    ]);
    const next = applyCCValues(prev, [message(3, 7, 90)]);

    expect(next.inputs.map((form) => form.value)).toEqual([90, 90]);
    expect(applyCCValues(next, [message(3, 7, 90)])).toBe(next);
  });

  it("returns the previous state by identity when there is nothing to apply", () => {
    const prev = state([ccForm({ id: 1 })]);

    expect(applyCCValues(prev, [])).toBe(prev);
  });

  it("applies several messages at once", () => {
    const prev = state([
      ccForm({ id: 1, midiCC: 1 }),
      ccForm({ id: 2, midiCC: 2 }),
      ccForm({ id: 3, midiCC: 3 }),
    ]);
    const next = applyCCValues(prev, [message(1, 1, 20), message(1, 3, 30)]);

    expect(next.inputs.map((form) => form.value)).toEqual([20, 10, 30]);
  });
});

describe("alignSharedCCs", () => {
  it("gives a joining block the value its channel and CC already hold", () => {
    const prev = state([
      ccForm({ id: 1, midiCC: 7, value: 64 }),
      ccForm({ id: 2, midiCC: 7, value: 100 }),
    ]);

    expect(alignSharedCCs(prev, 1).inputs.map((form) => form.value)).toEqual([
      100, 100,
    ]);
  });

  it("leaves a joining block alone when nothing shares its channel and CC", () => {
    const prev = state([
      ccForm({ id: 1, midiCC: 7, value: 64 }),
      ccForm({ id: 2, midiCC: 8, value: 100 }),
      ccForm({ id: 3, midiCC: 7, midiChannel: 2, value: 5 }),
    ]);

    expect(alignSharedCCs(prev, 1)).toBe(prev);
  });

  it("settles a conflicting preset on the last block's value", () => {
    const prev = state([
      ccForm({ id: 1, midiCC: 7, value: 10 }),
      ccForm({ id: 2, midiCC: 7, value: 90 }),
    ]);

    expect(alignSharedCCs(prev).inputs.map((form) => form.value)).toEqual([
      90, 90,
    ]);
  });
});

describe("reconcileOrder", () => {
  it("adopts the proposed order when it names exactly the current blocks", () => {
    expect(reconcileOrder([1, 2, 3], [3, 1, 2])).toEqual([3, 1, 2]);
  });

  it("keeps a block the proposed order does not know about", () => {
    expect(reconcileOrder([1, 2, 3, 4], [3, 1, 2])).toEqual([3, 1, 2, 4]);
  });

  it("drops ids that no longer exist and dedupes repeats", () => {
    expect(reconcileOrder([1, 2], [2, 9, 2, 1])).toEqual([2, 1]);
  });
});

describe("sortByOrder", () => {
  it("sorts blocks into the given order", () => {
    const blocks = [{ id: 1 }, { id: 2 }, { id: 3 }];

    expect(sortByOrder(blocks, [3, 1, 2]).map((b) => b.id)).toEqual([3, 1, 2]);
  });

  it("never drops a block missing from the order", () => {
    const blocks = [{ id: 1 }, { id: 2 }, { id: 3 }];

    expect(sortByOrder(blocks, [2]).map((b) => b.id)).toEqual([2, 1, 3]);
  });

  it("does not mutate its input", () => {
    const blocks = [{ id: 1 }, { id: 2 }];
    sortByOrder(blocks, [2, 1]);

    expect(blocks.map((b) => b.id)).toEqual([1, 2]);
  });
});

describe("getSharedMidiChannel", () => {
  it("returns the channel when every block shares it", () => {
    expect(getSharedMidiChannel([{ midiChannel: 5 }, { midiChannel: 5 }])).toBe(
      5,
    );
  });

  it("returns null when blocks disagree", () => {
    expect(
      getSharedMidiChannel([{ midiChannel: 5 }, { midiChannel: 6 }]),
    ).toBeNull();
  });

  it("returns null with no blocks", () => {
    expect(getSharedMidiChannel([])).toBeNull();
  });
});
