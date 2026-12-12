'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

import { CustomLoader } from '@/components/general/CustomLoader';

export type ModalVariant = 'info' | 'danger';

export type ModalProps = {
  open: boolean;
  title: string;
  description?: string;
  variant?: ModalVariant;
  confirmLabel?: string;
  cancelLabel?: string;
  showCancel?: boolean;
  successTitle?: string;
  successDescription?: string;
  onConfirm?: () => void | Promise<void>;
  onCancel: () => void;
  children?: React.ReactNode;
};

type ModalPhase = 'idle' | 'loading' | 'success' | 'error';

export function Modal({
  open,
  title,
  description,
  variant = 'info',
  confirmLabel,
  cancelLabel = 'Cancel',
  showCancel = true,
  successTitle,
  successDescription,
  onConfirm,
  onCancel,
  children,
}: ModalProps) {
  const [phase, setPhase] = useState<ModalPhase>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPhase('idle');
      setErrorMessage(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && phase !== 'loading') onCancel();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onCancel, phase]);

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  async function handleConfirm() {
    if (!onConfirm) {
      onCancel();
      return;
    }

    setPhase('loading');
    setErrorMessage(null);

    try {
      await onConfirm();
      setPhase('success');
    } catch (err) {
      setPhase('error');
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  if (typeof window === 'undefined') return null;

  const isDanger = variant === 'danger';
  const isLoading = phase === 'loading';
  const isSuccess = phase === 'success';
  const isError = phase === 'error';
  const isDone = isSuccess || isError;

  const confirmClasses = isDanger
    ? 'bg-red-600 hover:bg-red-700 text-white'
    : 'bg-primary hover:bg-primary-dark text-white';

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => !isLoading && onCancel()}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
          />

          <motion.div
            key="modal-panel"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2"
          >
            <div className="relative rounded-3xl bg-white p-6 shadow-2xl">
              <button
                type="button"
                onClick={() => !isLoading && onCancel()}
                disabled={isLoading}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-secondary-text transition-colors hover:bg-background hover:text-primary-text disabled:opacity-50"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>

              {isSuccess && (
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft">
                  <CheckCircle2 className="h-6 w-6 text-primary" />
                </div>
              )}
              {isError && (
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
                  <AlertCircle className="h-6 w-6 text-red-600" />
                </div>
              )}

              <h2
                className={`text-lg font-semibold text-primary-text ${
                  isDone ? 'text-center' : 'pr-10'
                }`}
              >
                {isSuccess
                  ? successTitle ?? 'Success'
                  : isError
                    ? 'Something went wrong'
                    : title}
              </h2>

              {isSuccess && (
                <p className="mt-2 text-center text-sm leading-6 text-secondary-text">
                  {successDescription ?? 'The action was completed.'}
                </p>
              )}

              {isError && errorMessage && (
                <p className="mt-2 text-center text-sm leading-6 text-red-600">
                  {errorMessage}
                </p>
              )}

              {!isDone && description && (
                <p className="mt-2 text-sm leading-6 text-secondary-text">
                  {description}
                </p>
              )}

              {children && !isDone && <div className="mt-4">{children}</div>}

              <div className="mt-6 flex justify-end gap-2">
                {isDone ? (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="w-full rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                  >
                    Close
                  </button>
                ) : (
                  <>
                    {showCancel && (
                      <button
                        type="button"
                        onClick={onCancel}
                        disabled={isLoading}
                        className="rounded-full border border-outline-color px-5 py-2 text-sm font-semibold text-primary-text transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {cancelLabel}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleConfirm}
                      disabled={isLoading}
                      className={`inline-flex min-w-[90px] items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${confirmClasses}`}
                    >
                      {isLoading ? (
                        <CustomLoader size="sm" color="light" />
                      ) : (
                        confirmLabel ?? 'Confirm'
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}