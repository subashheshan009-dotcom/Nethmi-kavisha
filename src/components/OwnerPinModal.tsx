import { FormEvent, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Lock, X } from 'lucide-react';
import { OWNER_PASSCODE } from '../types/album';

interface OwnerPinModalProps {
  open: boolean;
  onClose: () => void;
  onUnlock: () => void;
}

export function OwnerPinModal({ open, onClose, onUnlock }: OwnerPinModalProps) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setPin('');
    setError(null);
    setShowPin(false);
    window.setTimeout(() => inputRef.current?.focus(), 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (pin.trim() === OWNER_PASSCODE) {
      setError(null);
      setPin('');
      onUnlock();
      onClose();
      return;
    }
    setError('Incorrect passcode. Please try again.');
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Unlock owner mode"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1c1a]/55 backdrop-blur-xs p-5"
    >
      <div className="relative w-full max-w-sm bg-[#fcfbf8] border border-[#dfd9cf] p-7 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close passcode modal"
          className="absolute top-4 right-4 w-9 h-9 inline-flex items-center justify-center text-[#5c574f] hover:text-[#1e1c1a] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-6">
          <div className="w-10 h-10 inline-flex items-center justify-center bg-[#f6f5f2] border border-[#dfd9cf] text-[#8f5c04] mb-4">
            <Lock className="w-4 h-4" />
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#1e1c1a] leading-tight">
            Owner Mode
          </h2>
          <p className="text-xs text-[#5c574f] leading-relaxed mt-1.5">
            Enter the owner passcode to unlock photo & video uploads, caption editing, and cover settings. Guests remain view-only.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="owner-passcode-input"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#1e1c1a] mb-2"
            >
              Passcode
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                id="owner-passcode-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter passcode"
                className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 text-sm tracking-[0.2em] bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] placeholder:tracking-normal placeholder:text-[#8c8579] focus:outline-none focus:border-[#8f5c04] focus:ring-1 focus:ring-[#8f5c04]"
              />
              <button
                type="button"
                aria-label={showPin ? 'Hide passcode' : 'Show passcode'}
                onClick={() => setShowPin((prev) => !prev)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-[#5c574f] hover:text-[#1e1c1a] cursor-pointer"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-[#8a2d1b] bg-[#faece9] border border-[#e3b9b0] px-3 py-2"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 text-xs font-medium text-[#5c574f] hover:text-[#1e1c1a] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-6 py-2 text-xs font-semibold bg-[#1e1c1a] text-[#fcfbf8] hover:bg-[#8f5c04] transition-colors cursor-pointer"
            >
              Unlock Studio
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
