import { useCallback, useEffect, useRef, useState } from "react";
import type { MidiCCFormData } from "../types";
import { bindingKey, type CCMessage } from "../util/blocks";
import { MIDI_CC_WIRE_MS, MIDI_MAX_VALUE } from "../util/midi";
import {
  MODULATION_TICK_MS,
  MODULATORS,
  type ModulationMode,
} from "../util/modulation";
import { startTicker } from "../util/ticker";

interface UseModulationParams {
  ccForms: MidiCCFormData[];
  sendCC: (midiChannel: number, midiCC: number, value: number) => void;
  updateCCValues: (messages: CCMessage[]) => void;
  presetGeneration: number;
}

const useModulation = ({
  ccForms,
  sendCC,
  updateCCValues,
  presetGeneration,
}: UseModulationParams) => {
  const [activeModulation, setActiveModulation] =
    useState<ModulationMode | null>(null);
  const ccFormsRef = useRef(ccForms);

  useEffect(() => {
    ccFormsRef.current = ccForms;
  }, [ccForms]);

  const transmit = useCallback(
    (messages: CCMessage[]) => {
      updateCCValues(messages);
      messages.forEach(({ midiChannel, midiCC, value }) =>
        sendCC(midiChannel, midiCC, value),
      );
    },
    [sendCC, updateCCValues],
  );

  const handleRandomizeCCValues = useCallback(() => {
    setActiveModulation(null);

    const bindings = new Map(
      ccFormsRef.current.map((form) => [bindingKey(form), form]),
    );
    transmit(
      Array.from(bindings.values(), ({ midiChannel, midiCC }) => ({
        midiChannel,
        midiCC,
        value: Math.floor(Math.random() * (MIDI_MAX_VALUE + 1)),
      })),
    );
  }, [transmit]);

  const handleToggleWave = useCallback(
    () => setActiveModulation((mode) => (mode === "wave" ? null : "wave")),
    [],
  );

  const handleToggleDrift = useCallback(
    () => setActiveModulation((mode) => (mode === "drift" ? null : "drift")),
    [],
  );

  useEffect(() => {
    if (!activeModulation) return;

    const advance = MODULATORS[activeModulation]();
    let wireFreeAt = 0;

    const tick = () => {
      const now = performance.now();
      if (now < wireFreeAt) return;

      const messages = advance(ccFormsRef.current, now);
      if (messages.length === 0) return;

      wireFreeAt = now + messages.length * MIDI_CC_WIRE_MS;
      transmit(messages);
    };

    tick();
    return startTicker(tick, MODULATION_TICK_MS);
  }, [activeModulation, presetGeneration, transmit]);

  return {
    activeModulation,
    handleRandomizeCCValues,
    handleToggleWave,
    handleToggleDrift,
  };
};

export default useModulation;
