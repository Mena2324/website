import { useEffect, useRef } from 'react';

export function SpotlightCursor() {
  const overlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.4;
    let currentX = targetX;
    let currentY = targetY;
    let isVisible = false;
    let rafId = 0;

    const updateGradient = (x: number, y: number, active: boolean) => {
      const opacity = active ? 1 : 0.45;
      el.style.opacity = String(opacity);
      el.style.background = [
        `radial-gradient(110px circle at ${x}px ${y}px, rgba(255, 255, 255, 0.22) 0%, rgba(224, 231, 255, 0.12) 45%, transparent 100%)`,
        `radial-gradient(320px circle at ${x}px ${y}px, rgba(167, 139, 250, 0.20) 0%, rgba(125, 211, 252, 0.10) 45%, rgba(15, 23, 42, 0) 100%)`,
        `radial-gradient(560px circle at ${x}px ${y}px, rgba(56, 189, 248, 0.08) 0%, transparent 72%)`,
      ].join(', ');
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      isVisible = true;
      if (prefersReducedMotion) {
        updateGradient(targetX, targetY, true);
      }
    };

    const onPointerLeave = () => {
      isVisible = false;
    };

    if (prefersReducedMotion) {
      updateGradient(currentX, currentY, false);
    } else {
      const tick = () => {
        currentX += (targetX - currentX) * 0.18;
        currentY += (targetY - currentY) * 0.18;
        updateGradient(currentX, currentY, isVisible);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[60] mix-blend-screen transition-opacity duration-300"
    />
  );
}
