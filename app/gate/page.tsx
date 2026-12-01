'use client';

import { useState } from 'react';

export default function GatePage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!password || submitting) return;
    setSubmitting(true);
    setError('');
    const res = await fetch('/api/gate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    setSubmitting(false);
    if (res.ok) {
      window.location.href = '/';
    } else {
      const json = await res.json();
      setError(json.error ?? 'Wrong password');
    }
  }

  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col items-center justify-center gap-6 border-x border-line px-6">
      <div className="font-display text-5xl tracking-wide">
        L<span className="text-red">-</span><span className="text-red">ONLY</span>
      </div>
      <div className="text-[10px] tracking-[0.15em] text-text-dim uppercase -mt-4">
        Locals only. Transplants accepted.
      </div>

      <div className="w-full flex flex-col gap-2.5">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Password"
          autoFocus
          className="w-full bg-bg-card border border-line text-text px-3 py-2.5 text-sm rounded-sm text-center"
        />
        <button
          onClick={submit}
          disabled={!password || submitting}
          className="w-full bg-red text-white py-2.5 text-xs uppercase tracking-wide rounded-sm disabled:opacity-50"
        >
          Enter
        </button>
        {error && <div className="text-[10px] text-red text-center">{error}</div>}
      </div>
    </div>
  );
}
