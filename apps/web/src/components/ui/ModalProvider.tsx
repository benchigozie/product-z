'use client';

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { Modal, type ModalVariant } from './Modal';

type BaseOptions = {
  title: string;
  description?: string;
  confirmLabel?: string;
  successTitle?: string;
  successDescription?: string;
  action?: () => Promise<void>;
};

type AlertOptions = BaseOptions;

type ConfirmOptions = BaseOptions & {
  cancelLabel?: string;
  variant?: ModalVariant;
};

type ModalContextValue = {
  showAlert: (opts: AlertOptions) => Promise<void>;
  showConfirm: (opts: ConfirmOptions) => Promise<boolean>;
};

const ModalContext = createContext<ModalContextValue | undefined>(undefined);

type ModalState =
  | { kind: 'alert'; opts: AlertOptions }
  | { kind: 'confirm'; opts: ConfirmOptions }
  | null;

export function ModalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ModalState>(null);
  const [resolve, setResolve] = useState<((value: any) => void) | null>(null);

  const showAlert = useCallback((opts: AlertOptions) => {
    return new Promise<void>((res) => {
      setState({ kind: 'alert', opts });
      setResolve(() => () => res());
    });
  }, []);

  const showConfirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((res) => {
      setState({ kind: 'confirm', opts });
      setResolve(() => (value: boolean) => res(value));
    });
  }, []);

  function close(result: any) {
    resolve?.(result);
    setState(null);
    setResolve(null);
  }

  const title = state?.opts.title ?? '';
  const description = state?.opts.description;
  const confirmLabel =
    state?.opts.confirmLabel ?? (state?.kind === 'confirm' ? 'Confirm' : 'OK');
  const cancelLabel =
    state?.kind === 'confirm' ? state.opts.cancelLabel : undefined;
  const variant: ModalVariant =
    state?.kind === 'confirm' ? (state.opts.variant ?? 'info') : 'info';
  const successTitle = state?.opts.successTitle;
  const successDescription = state?.opts.successDescription;
  const action = state?.opts.action;

  return (
    <ModalContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      <Modal
        open={!!state}
        title={title}
        description={description}
        variant={variant}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        showCancel={state?.kind === 'confirm'}
        successTitle={successTitle}
        successDescription={successDescription}
        onCancel={() => close(false)}
        onConfirm={action}
      />
    </ModalContext.Provider>
  );
}

export function useModal() {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error('useModal must be used within a ModalProvider');
  return ctx;
}