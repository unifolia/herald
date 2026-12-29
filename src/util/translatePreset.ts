import type { MidiCCFormData } from "../types";
import type { ParsedPreset } from "./presetIo";
import { isMidiValue } from "./midi";

export interface CatalogCC {
  name: string;
  cc: number;
}

export type DeviceCatalog = Record<string, CatalogCC[]>;
export type PresetCatalog = Record<string, DeviceCatalog>;

export interface TranslateOptions {
  backgroundColor: string;
  maxBlocks: number;
}

export interface TranslateResult {
  preset: ParsedPreset;
  truncated: number;
}

const CATALOG_URL = `${import.meta.env.BASE_URL}presetCatalog.json`;
const CATALOG_TIMEOUT_MS = 15000;

let catalogPromise: Promise<PresetCatalog> | null = null;
let cachedCatalog: PresetCatalog | null = null;

export const getCachedPresetCatalog = (): PresetCatalog | null => cachedCatalog;

export const fetchPresetCatalog = (): Promise<PresetCatalog> => {
  if (!catalogPromise) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CATALOG_TIMEOUT_MS);

    catalogPromise = fetch(CATALOG_URL, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`presetCatalog.json: ${res.status}`);
        return res.json() as Promise<PresetCatalog>;
      })
      .then((data) => {
        cachedCatalog = data;
        return data;
      })
      .catch((error) => {
        catalogPromise = null;
        throw error;
      })
      .finally(() => clearTimeout(timeout));
  }
  return catalogPromise;
};

const DEFAULT_CC_VALUE = 64;
const DEFAULT_MIDI_CHANNEL = 1;

const keepWithinLimit = (entries: CatalogCC[], maxBlocks: number) => {
  if (entries.length <= maxBlocks) return entries;

  const seenCCs = new Set<number>();
  const firsts: CatalogCC[] = [];
  const repeats: CatalogCC[] = [];
  entries.forEach((entry) => {
    (seenCCs.has(entry.cc) ? repeats : firsts).push(entry);
    seenCCs.add(entry.cc);
  });

  const kept = new Set([...firsts, ...repeats].slice(0, maxBlocks));
  return entries.filter((entry) => kept.has(entry));
};

// Translates data from openMIDI project
// https://github.com/Morningstar-Engineering/openmidi
export const translateDevice = (
  name: string,
  ccs: CatalogCC[],
  { backgroundColor, maxBlocks }: TranslateOptions,
): TranslateResult => {
  const valid = ccs.filter(
    (entry) =>
      typeof entry?.name === "string" &&
      entry.name !== "" &&
      isMidiValue(entry.cc),
  );
  const usable = keepWithinLimit(valid, maxBlocks);

  const inputs: MidiCCFormData[] = usable.map((entry, index) => ({
    id: index + 1,
    midiChannel: DEFAULT_MIDI_CHANNEL,
    midiCC: entry.cc,
    value: DEFAULT_CC_VALUE,
    label: entry.name,
    backgroundColor,
  }));

  return {
    preset: {
      name,
      inputs,
      pcForms: [],
      formOrder: inputs.map((input) => input.id),
    },
    truncated: valid.length - usable.length,
  };
};
