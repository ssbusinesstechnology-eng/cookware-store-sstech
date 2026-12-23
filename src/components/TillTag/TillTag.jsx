import { useEffect, useRef, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { till } from '../../config/business';
import './TillTag.css';

/**
 * Till number card. "hanging" swings once from a cord (footer);
 * "inline" is a flat card (checkout). Tapping opens a larger view with a copy button.
 */
export function TillTag({ variant = 'hanging' }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const closeRef = useRef(null);
  const openerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    openerRef.current?.focus();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(till.number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const digits = till.number.split('');

  return (
    <>
      <div className={`till till-${variant}`}>
        {variant === 'hanging' && <span className="till-cord" aria-hidden="true" />}
        <button
          type="button"
          ref={openerRef}
          className="till-card"
          onClick={() => setOpen(true)}
          aria-label={`M-Pesa Buy Goods till number ${till.number}, ${till.name}. Open to copy.`}
        >
          <span className="till-brand">Lipa na M-Pesa</span>
          <span className="till-kind">Buy Goods Till Number</span>
          <span className="till-digits" aria-hidden="true">
            {digits.map((d, i) => <span key={i}>{d}</span>)}
          </span>
          <span className="till-name">{till.name}</span>
        </button>
      </div>

      {open && (
        <div className="till-backdrop" onClick={close}>
          <div
            className="till-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="till-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" ref={closeRef} className="till-close" onClick={close} aria-label="Close">
              <X size={18} />
            </button>
            <h2 id="till-title">Pay at the till</h2>
            <p className="till-kind-lg">M-Pesa, Buy Goods Till Number</p>
            <p className="till-number" aria-label={`Till number ${digits.join(' ')}`}>{till.number}</p>
            <p className="till-name-lg">{till.name}</p>
            <button type="button" className="till-copy" onClick={copy}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Copied' : 'Copy till number'}
            </button>
            <p className="till-note">
              Paying in person or by phone at the shop? Use this till. Online orders are paid
              with the M-Pesa prompt at checkout.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
