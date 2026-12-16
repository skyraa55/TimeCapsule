import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import QuickCaptureModal from './QuickCaptureModal';

const CaptureContext = createContext(null);
export const useCapture = () => useContext(CaptureContext);

// Quick Capture can be opened from anywhere in the app. `version` bumps after each
// successful capture so pages can refetch.
export function CaptureProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const openCapture = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ openCapture, version }), [openCapture, version]);

  return (
    <CaptureContext.Provider value={value}>
      {children}
      <QuickCaptureModal open={open} onClose={close} onCreated={() => setVersion((v) => v + 1)} />
    </CaptureContext.Provider>
  );
}
