'use client';

import { useEffect, useState } from 'react';

export function Splash() {
  const [hide, setHide] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setHide(true), 900);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className={`fixed inset-0 bg-black z-[100] flex flex-col items-center justify-center transition-opacity duration-500 ${
        hide ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="font-display text-5xl tracking-wide">
        L<span className="text-red">-</span><span className="text-red">ONLY</span>
      </div>
      <div className="text-[10px] tracking-[0.15em] text-text-dim mt-2.5 uppercase">
        Locals only. Transplants accepted.
      </div>
    </div>
  );
}
