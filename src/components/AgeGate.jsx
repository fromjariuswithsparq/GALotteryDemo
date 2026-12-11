// Traceability: GAL-36 (18+ age gate on first visit) · FR-17 · BR-6 · NFR-1.
import { useEffect, useRef, useState } from 'react';

export const AGE_KEY = 'pg.ageConfirmed';

function readConfirmed() {
  try {
    return window.localStorage.getItem(AGE_KEY) === 'yes';
  } catch {
    return false;
  }
}

export default function AgeGate({ children }) {
  const [status, setStatus] = useState(() => (readConfirmed() ? 'confirmed' : 'asking'));
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (status === 'asking' && dialog && !dialog.open) dialog.showModal();
  }, [status]);

  function confirm() {
    try {
      window.localStorage.setItem(AGE_KEY, 'yes');
    } catch {
      // Storage unavailable: confirm for this visit only.
    }
    dialogRef.current?.close();
    setStatus('confirmed');
    requestAnimationFrame(() => document.getElementById('main')?.focus());
  }

  function decline() {
    dialogRef.current?.close();
    setStatus('blocked');
  }

  if (status === 'blocked') {
    return (
      <main id="main" className="age-blocked" tabIndex={-1}>
        <h1>Sorry, you must be 18 or older</h1>
        <p>Peach Grove Lottery is only for players aged 18 and over.</p>
        <h2>Play responsibly</h2>
        <p>
          If gambling is affecting you or someone you know, free and confidential help is available
          24/7 from the National Problem Gambling Helpline: call or text <strong>1-800-GAMBLER</strong>.
        </p>
      </main>
    );
  }

  return (
    <>
      {/* Content stays rendered but inert (unfocusable, hidden from AT) until age is confirmed. */}
      <div inert={status === 'asking'}>{children}</div>
      {status === 'asking' && (
        <dialog
          ref={dialogRef}
          className="age-gate"
          aria-labelledby="age-gate-title"
          aria-describedby="age-gate-desc"
          onCancel={(e) => e.preventDefault()}
        >
          <h2 id="age-gate-title">Are you 18 or older?</h2>
          <p id="age-gate-desc">
            You must be 18 or older to use Peach Grove Lottery. This is a demo site. No real money.
          </p>
          <div className="age-gate-actions">
            <button type="button" className="btn btn-primary" onClick={confirm} autoFocus>
              Yes, I am 18 or older
            </button>
            <button type="button" className="btn" onClick={decline}>
              No
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
