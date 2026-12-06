import { useMemo, useSyncExternalStore } from 'react';

interface Breakpoints {
  sm: number;
  md: number;
  lg: number;
  xl: number;
  '2xl': number;
}

const defaultBreakpoints: Breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

const serverSize = { width: 1024, height: 768 };
let windowSize = typeof window === 'undefined'
  ? serverSize
  : { width: window.innerWidth, height: window.innerHeight };
const subscribers = new Set<() => void>();
let frameId: number | null = null;

function getSnapshot() {
  return windowSize;
}

function getServerSnapshot() {
  return serverSize;
}

function notify() {
  frameId = null;
  for (const subscriber of subscribers) subscriber();
}

function subscribe(subscriber: () => void) {
  subscribers.add(subscriber);
  if (subscribers.size === 1 && typeof window !== 'undefined') {
    window.addEventListener('resize', scheduleResize);
  }
  return () => {
    subscribers.delete(subscriber);
    if (subscribers.size === 0 && typeof window !== 'undefined') {
      window.removeEventListener('resize', scheduleResize);
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
    }
  };
}

function scheduleResize() {
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = requestAnimationFrame(() => {
    windowSize = { width: window.innerWidth, height: window.innerHeight };
    notify();
  });
}

/**
 * 响应式布局Hook：所有调用方共享一个 resize 监听与尺寸快照。
 */
export function useResponsive(customBreakpoints?: Partial<Breakpoints>) {
  const breakpoints = useMemo(() => ({ ...defaultBreakpoints, ...customBreakpoints }), [customBreakpoints]);
  const windowSize = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const isMobile = windowSize.width < breakpoints.md;
  const isTablet = windowSize.width >= breakpoints.md && windowSize.width < breakpoints.lg;
  const isDesktop = windowSize.width >= breakpoints.lg;
  const isSm = windowSize.width >= breakpoints.sm;
  const isMd = windowSize.width >= breakpoints.md;
  const isLg = windowSize.width >= breakpoints.lg;
  const isXl = windowSize.width >= breakpoints.xl;
  const is2xl = windowSize.width >= breakpoints['2xl'];

  return { windowSize, isMobile, isTablet, isDesktop, isSm, isMd, isLg, isXl, is2xl };
}
