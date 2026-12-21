import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { mapCtl, panByPixels, zoomAt } from './mapCtl.js';

/** Mouse drag / wheel and touch drag / pinch for the flat surface map. Active only in surface mode. */
export default function MapControls({ active }) {
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    if (!active) return undefined;
    const el = gl.domElement;
    const pointers = new Map();
    let pinch = 0;
    const rel = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

    const down = (e) => { el.setPointerCapture?.(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; };
    const up = (e) => { pointers.delete(e.pointerId); pinch = 0; };
    const move = (e) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      if (pointers.size === 1) {
        panByPixels(e.clientX - prev[0], e.clientY - prev[1]);
      } else if (pointers.size === 2) {
        pointers.set(e.pointerId, [e.clientX, e.clientY]);
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) {
          const r = el.getBoundingClientRect();
          zoomAt(dist / pinch, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
        }
        pinch = dist;
        return;
      }
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
    };
    const wheel = (e) => {
      e.preventDefault();
      const [x, y] = rel(e);
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), x, y);
    };

    const prevTouch = el.style.touchAction;
    el.style.touchAction = 'none';
    el.classList.add('is-map');
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.style.touchAction = prevTouch;
      el.classList.remove('is-map');
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    };
  }, [active, gl]);

  return null;
}
