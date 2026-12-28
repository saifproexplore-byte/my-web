import { useEffect, useState } from 'react';

const MOBILE_MAX_WIDTH = 767;
const DESKTOP_MIN_WIDTH = 1024;

export function checkIsDesktopViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const width = window.innerWidth;
  if (width <= MOBILE_MAX_WIDTH) return false;
  if (width >= DESKTOP_MIN_WIDTH) return true;
  // Between 768px–1023px: allow desktop/laptop split-screen (fine pointer), block touch tablets/phones
  const hasFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;
  return hasFinePointer;
}

export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => checkIsDesktopViewport());

  useEffect(() => {
    const update = () => {
      setIsDesktop(checkIsDesktopViewport());
    };
    update();
    window.addEventListener('resize', update);
    const mqPointer = window.matchMedia?.('(pointer: fine)');
    mqPointer?.addEventListener('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mqPointer?.removeEventListener('change', update);
    };
  }, []);

  return isDesktop;
}
