import { useCallback, useMemo, useRef, useState } from "react";
import type { MidiCCFormData, MidiPCFormData } from "../types";
import type { ParsedPreset } from "../util/presetIo";
import {
  alignSharedCCs,
  applyCCValues,
  getSharedMidiChannel,
  reconcileOrder,
  sortByOrder,
  type CCMessage,
} from "../util/blocks";

const INITIAL_CC_ID = 1;
const INITIAL_PC_ID = -1;

type FormEntry =
  | { type: "cc"; data: MidiCCFormData }
  | { type: "pc"; data: MidiPCFormData };

const createInitialCC = (backgroundColor: string): MidiCCFormData[] => [
  {
    id: INITIAL_CC_ID,
    midiChannel: 1,
    midiCC: 1,
    value: 64,
    label: "MIDI Control Block",
    backgroundColor,
  },
];

const createInitialPC = (backgroundColor: string): MidiPCFormData[] => [
  {
    id: INITIAL_PC_ID,
    midiChannel: 1,
    program: 0,
    label: "Program Change",
    backgroundColor,
  },
];

const usePresetBlocks = (initialBackgroundColor: string, maxBlocks: number) => {
  const [forms, setForms] = useState(() => ({
    name: "Untitled Preset",
    inputs: createInitialCC(initialBackgroundColor),
  }));
  const [pcForms, setPcForms] = useState<MidiPCFormData[]>(() =>
    createInitialPC(initialBackgroundColor),
  );
  const [formOrder, setFormOrder] = useState<number[]>([
    INITIAL_CC_ID,
    INITIAL_PC_ID,
  ]);
  const [presetGeneration, setPresetGeneration] = useState(0);
  const nextIdRef = useRef(INITIAL_CC_ID + 1);
  const nextPcIdRef = useRef(INITIAL_PC_ID - 1);

  const blockCount = forms.inputs.length + pcForms.length;

  const sharedMidiChannel = useMemo(
    () => getSharedMidiChannel([...forms.inputs, ...pcForms]),
    [forms.inputs, pcForms],
  );

  const allItems = useMemo(() => formOrder.map((id) => ({ id })), [formOrder]);

  const allFormsById = useMemo(() => {
    const map = new Map<number, FormEntry>();
    forms.inputs.forEach((form) =>
      map.set(form.id, { type: "cc", data: form }),
    );
    pcForms.forEach((form) =>
      map.set(form.id, { type: "pc", data: form }),
    );
    return map;
  }, [forms.inputs, pcForms]);

  const updateCCValues = useCallback((messages: CCMessage[]) => {
    setForms((prev) => applyCCValues(prev, messages));
  }, []);

  const setCCValue = useCallback(
    (midiChannel: number, midiCC: number, value: number) =>
      updateCCValues([{ midiChannel, midiCC, value }]),
    [updateCCValues],
  );

  const handleReorder = useCallback((reorderedIds: number[]) => {
    setFormOrder((prev) => reconcileOrder(prev, reorderedIds));
    setForms((prev) => ({
      ...prev,
      inputs: sortByOrder(prev.inputs, reorderedIds),
    }));
    setPcForms((prev) => sortByOrder(prev, reorderedIds));
  }, []);

  const handleGlobalMidiChannelChange = useCallback(
    (newGlobalChannel: number) => {
      setForms((prev) =>
        alignSharedCCs({
          ...prev,
          inputs: prev.inputs.map((form) => ({
            ...form,
            midiChannel: newGlobalChannel,
          })),
        }),
      );
      setPcForms((prev) =>
        prev.map((pc) => ({ ...pc, midiChannel: newGlobalChannel })),
      );
    },
    [],
  );

  const getInheritedBlockDefaults = useCallback(() => {
    for (let i = formOrder.length - 1; i >= 0; i--) {
      const entry = allFormsById.get(formOrder[i]);
      if (entry) {
        return {
          backgroundColor: entry.data.backgroundColor,
          midiChannel: entry.data.midiChannel,
        };
      }
    }
    return { backgroundColor: initialBackgroundColor, midiChannel: 1 };
  }, [allFormsById, formOrder, initialBackgroundColor]);

  const handleAddCCInput = useCallback(() => {
    if (blockCount >= maxBlocks) return;

    const id = nextIdRef.current++;
    const { backgroundColor, midiChannel } = getInheritedBlockDefaults();
    setForms((prev) =>
      alignSharedCCs(
        {
          ...prev,
          inputs: [
            ...prev.inputs,
            {
              id,
              midiChannel,
              midiCC: 1,
              value: 64,
              label: "MIDI Control Block",
              backgroundColor,
            },
          ],
        },
        id,
      ),
    );
    setFormOrder((prev) => [...prev, id]);
  }, [blockCount, getInheritedBlockDefaults, maxBlocks]);

  const handleRemoveCCForm = useCallback((id: number) => {
    setForms((prev) => ({
      ...prev,
      inputs: prev.inputs.filter((form) => form.id !== id),
    }));
    setFormOrder((prev) => prev.filter((formId) => formId !== id));
  }, []);

  const handleAddPCInput = useCallback(() => {
    if (blockCount >= maxBlocks) return;

    const id = nextPcIdRef.current--;
    const { backgroundColor, midiChannel } = getInheritedBlockDefaults();
    setPcForms((prev) => [
      ...prev,
      {
        id,
        midiChannel,
        program: 0,
        label: "Program Change",
        backgroundColor,
      },
    ]);
    setFormOrder((prev) => [...prev, id]);
  }, [blockCount, getInheritedBlockDefaults, maxBlocks]);

  const handleRemovePCForm = useCallback((id: number) => {
    setPcForms((prev) => prev.filter((pc) => pc.id !== id));
    setFormOrder((prev) => prev.filter((formId) => formId !== id));
  }, []);

  const updateCCFormField = useCallback(
    (id: number, field: keyof MidiCCFormData, value: string | number) => {
      setForms((prev) => {
        const next = {
          ...prev,
          inputs: prev.inputs.map((form) =>
            form.id === id ? { ...form, [field]: value } : form,
          ),
        };
        return field === "midiChannel" || field === "midiCC"
          ? alignSharedCCs(next, id)
          : next;
      });
    },
    [],
  );

  const updatePCFormField = useCallback(
    (id: number, field: keyof MidiPCFormData, value: string | number) => {
      setPcForms((prev) =>
        prev.map((form) =>
          form.id === id ? { ...form, [field]: value } : form,
        ),
      );
    },
    [],
  );

  const setPresetName = useCallback((name: string) => {
    setForms((prev) => ({ ...prev, name }));
  }, []);

  const setPresetState = useCallback((preset: ParsedPreset) => {
    setForms(alignSharedCCs({ name: preset.name, inputs: preset.inputs }));
    setPcForms(preset.pcForms);
    setFormOrder(preset.formOrder);
    setPresetGeneration((generation) => generation + 1);

    const allIds = [
      ...preset.inputs.map((form) => form.id),
      ...preset.pcForms.map((form) => form.id),
    ];
    nextIdRef.current = Math.max(...allIds, 0) + 1;
    nextPcIdRef.current = Math.min(...allIds, 0) - 1;
  }, []);

  return {
    forms,
    pcForms,
    formOrder,
    sharedMidiChannel,
    presetGeneration,
    allItems,
    allFormsById,
    setCCValue,
    handleAddCCInput,
    handleAddPCInput,
    handleRemoveCCForm,
    handleRemovePCForm,
    updateCCFormField,
    updatePCFormField,
    updateCCValues,
    handleReorder,
    handleGlobalMidiChannelChange,
    setPresetName,
    setPresetState,
  };
};

export default usePresetBlocks;
