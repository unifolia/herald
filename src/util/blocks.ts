import type { MidiCCFormData } from "../types";

interface CCFormsState {
  inputs: MidiCCFormData[];
}

const updateInputs = <T extends CCFormsState>(
  prev: T,
  nextValueFor: (form: MidiCCFormData) => number | undefined,
): T => {
  let changed = false;
  const inputs = prev.inputs.map((form) => {
    const value = nextValueFor(form);
    if (value === undefined || value === form.value) return form;

    changed = true;
    return { ...form, value };
  });

  return changed ? { ...prev, inputs } : prev;
};

export type CCMessage = Pick<
  MidiCCFormData,
  "midiChannel" | "midiCC" | "value"
>;

export const bindingKey = ({
  midiChannel,
  midiCC,
}: Pick<CCMessage, "midiChannel" | "midiCC">) => midiChannel * 128 + midiCC;

export const applyCCValues = <T extends CCFormsState>(
  prev: T,
  messages: CCMessage[],
): T => {
  const values = new Map(
    messages.map((message) => [bindingKey(message), message.value]),
  );
  return updateInputs(prev, (form) => values.get(bindingKey(form)));
};

export const alignSharedCCs = <T extends CCFormsState>(
  prev: T,
  joiningId?: number,
): T =>
  applyCCValues(
    prev,
    prev.inputs.filter((form) => form.id !== joiningId),
  );

export const reconcileOrder = (current: number[], proposed: number[]) => {
  const live = new Set(current);
  const placed = new Set<number>();
  const order: number[] = [];

  for (const id of proposed) {
    if (!live.has(id) || placed.has(id)) continue;
    placed.add(id);
    order.push(id);
  }
  for (const id of current) {
    if (!placed.has(id)) order.push(id);
  }

  return order;
};

export const sortByOrder = <T extends { id: number }>(
  blocks: T[],
  order: number[],
): T[] => {
  const position = new Map(order.map((id, index) => [id, index]));
  const positionOf = (block: T) => position.get(block.id) ?? order.length;
  return [...blocks].sort((a, b) => positionOf(a) - positionOf(b));
};

export const getSharedMidiChannel = (blocks: { midiChannel: number }[]) => {
  if (blocks.length === 0) return null;
  const [{ midiChannel }] = blocks;
  return blocks.every((block) => block.midiChannel === midiChannel)
    ? midiChannel
    : null;
};
