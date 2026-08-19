'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type Mode = 'email' | 'phone';

export function AuthGate({ prompt }: { prompt: string }) {
  const [mode, setMode] = useState<Mode>('email');
  const [value, setValue] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const supabase = createClient();

  async function sendMagicLink() {
    setStatus('sending');
    setErrorMsg('');
    const { error } = await supabase.auth.signInWithOtp({
      email: value,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setStatus('error');
      setErrorMsg(error.message);
    } else {
      setStatus('sent');
    }
  }

  async function sendPhoneOtp() {
    setStatus('sending');
    setErrorMsg('');
    const { error } = await supabase.auth.signInWithOtp({ phone: value });
    if (error) {
      setStatus('error');
      setErrorMsg(error.message);
    } else {
      setOtpSent(true);
      setStatus('idle');
    }
  }

  async function verifyPhoneOtp() {
    setStatus('sending');
    setErrorMsg('');
    const { error } = await supabase.auth.verifyOtp({ phone: value, token: otp, type: 'sms' });
    if (error) {
      setStatus('error');
      setErrorMsg(error.message);
    }
    // on success, onAuthStateChange in useUser() picks up the new session automatically
  }

  if (mode === 'email' && status === 'sent') {
    return (
      <div className="px-[18px] py-4 text-xs text-text-dim uppercase tracking-wide">
        Check your email for a sign-in link.
      </div>
    );
  }

  return (
    <div className="px-[18px] py-4 border-t border-line">
      <div className="text-[10px] text-text-faint uppercase tracking-wide mb-2">{prompt}</div>

      <div className="flex gap-4 mb-3 text-[10px] uppercase tracking-wide">
        <button
          className={mode === 'email' ? 'text-red' : 'text-text-dim'}
          onClick={() => { setMode('email'); setStatus('idle'); }}
        >
          Email
        </button>
        <button
          className={mode === 'phone' ? 'text-red' : 'text-text-dim'}
          onClick={() => { setMode('phone'); setStatus('idle'); }}
        >
          Phone
        </button>
      </div>

      {mode === 'email' && (
        <div className="flex gap-2">
          <input
            type="email"
            placeholder="you@email.com"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="flex-1 bg-bg-card border border-line text-text px-2.5 py-2 text-xs rounded-sm"
          />
          <button
            onClick={sendMagicLink}
            disabled={!value || status === 'sending'}
            className="bg-red text-white px-3.5 text-[11px] uppercase tracking-wide rounded-sm disabled:opacity-50"
          >
            Send link
          </button>
        </div>
      )}

      {mode === 'phone' && !otpSent && (
        <div className="flex gap-2">
          <input
            type="tel"
            placeholder="+1 555 555 5555"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="flex-1 bg-bg-card border border-line text-text px-2.5 py-2 text-xs rounded-sm"
          />
          <button
            onClick={sendPhoneOtp}
            disabled={!value || status === 'sending'}
            className="bg-red text-white px-3.5 text-[11px] uppercase tracking-wide rounded-sm disabled:opacity-50"
          >
            Send code
          </button>
        </div>
      )}

      {mode === 'phone' && otpSent && (
        <div className="flex gap-2">
          <input
            type="text"
            inputMode="numeric"
            placeholder="6-digit code"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="flex-1 bg-bg-card border border-line text-text px-2.5 py-2 text-xs rounded-sm"
          />
          <button
            onClick={verifyPhoneOtp}
            disabled={!otp || status === 'sending'}
            className="bg-red text-white px-3.5 text-[11px] uppercase tracking-wide rounded-sm disabled:opacity-50"
          >
            Verify
          </button>
        </div>
      )}

      {status === 'error' && <div className="text-[10px] text-red mt-2">{errorMsg}</div>}
    </div>
  );
}
