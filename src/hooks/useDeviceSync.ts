import { useEffect, useRef } from "react";
import type { MidiCCFormData } from "../types";

const useDeviceSync = (
  device: string,
  ccForms: MidiCCFormData[],
  sendCC: (midiChannel: number, midiCC: number, value: number) => void,
) => {
  const ccFormsRef = useRef(ccForms);

  useEffect(() => {
    ccFormsRef.current = ccForms;
  }, [ccForms]);

  useEffect(() => {
    if (!device) return;
    ccFormsRef.current.forEach(({ midiChannel, midiCC, value }) =>
      sendCC(midiChannel, midiCC, value),
    );
  }, [device, sendCC]);
};

export default useDeviceSync;
