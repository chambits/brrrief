'use client';

import { useActionState } from 'react';
import { requestEarlyAccess, type SignupState } from '@/early-access/actions';

const START: SignupState = { status: 'idle', message: '' };

export function EarlyAccess() {
  const [state, submit, pending] = useActionState(requestEarlyAccess, START);

  if (state.status === 'done') {
    return (
      <p className="signup-done" role="status">
        {state.message}
      </p>
    );
  }

  return (
    <form className="signup" action={submit}>
      <label htmlFor="signup-email">Work email</label>
      <div className="signup-row">
        <input id="signup-email" name="email" type="email" required autoComplete="email" placeholder="you@company.com" aria-describedby="signup-note" />
        <input className="signup-trap" name="company" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <button type="submit" className="btn pink landing-btn" disabled={pending}>
          {pending ? 'Sending…' : 'Get early access'}
        </button>
      </div>
      {state.status === 'error' ? (
        <p className="signup-error" role="alert">
          {state.message}
        </p>
      ) : null}
      <p id="signup-note" className="signup-note">
        We will email you once, when Brrrief is ready for other teams. Nothing else, and no sharing your address.
      </p>
    </form>
  );
}
