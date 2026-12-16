import type { FormEvent, ReactNode } from "react";
import { Modal } from "./Modal";

interface FormModalProps {
  open: boolean;
  title: string;
  formId: string;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitLabel?: string;
  busy?: boolean;
  size?: "lg" | "xl";
  children: ReactNode;
  error?: string | null;
}

export function FormModal({
  open,
  title,
  formId,
  onClose,
  onSubmit,
  submitLabel = "Simpan",
  busy = false,
  size,
  children,
  error,
}: FormModalProps) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size={size}
      footer={
        <>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={busy}>
            Batal
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={busy}>
            {busy ? "Menyimpan..." : submitLabel}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit}>
        {error ? (
          <div className="alert alert-danger py-2" role="alert">
            {error}
          </div>
        ) : null}
        {children}
      </form>
    </Modal>
  );
}
