'use client';
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import type { State } from '@/app/actions';

export function Submit({ children, className = 'btn b', pending: pendingText = 'Момент…' }: { children: React.ReactNode; className?: string; pending?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending} aria-disabled={pending}>{pending ? pendingText : children}</button>;
}

export function Msg({ state }: { state: State }) {
  if (!state) return null;
  return <p role={state.error ? 'alert' : 'status'} className={state.error ? 'err' : 'ok'}>{state.error ?? state.ok}</p>;
}

export function ActionForm({ action, children, className = 'form' }: {
  action: (s: State, f: FormData) => Promise<State>; children: React.ReactNode; className?: string;
}) {
  const [state, run] = useActionState(action, null);
  return <form action={run} className={className}>{children}<Msg state={state} /></form>;
}
