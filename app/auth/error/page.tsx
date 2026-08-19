export default function AuthErrorPage() {
  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col items-center justify-center gap-2 border-x border-line px-6 text-center">
      <div className="font-display text-3xl">
        L<span className="text-red">-</span><span className="text-red">ONLY</span>
      </div>
      <p className="text-sm text-text-dim">
        That sign-in link didn&apos;t work — it may have expired. Head back and try again.
      </p>
      <a href="/" className="mt-4 text-xs uppercase tracking-wide text-red underline underline-offset-2">
        Back to LA-ONLY
      </a>
    </div>
  );
}
