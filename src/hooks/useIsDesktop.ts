import { useEffect, useState } from 'react';

const MOBILE_MAX_WIDTH = 767;
const DESKTOP_MIN_WIDTH = 1024;

export function checkIsDesktopViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const width = window.innerWidth;
  if (width <= MOBILE_MAX_WIDTH) return false;
  if (width >= DESKTOP_MIN_WIDTH) return true;
  // Between 768px–1023px: block mobile phones/tablets UA, allow desktop/laptop split-screen (even touchscreen laptops)
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  return !isMobileUa;
}

export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => checkIsDesktopViewport());

  useEffect(() => {
    const update = () => {
      setIsDesktop(checkIsDesktopViewport());
    };
    update();
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
    };
  }, []);

  return isDesktop;
}
