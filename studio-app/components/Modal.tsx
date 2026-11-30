'use client';
import { useEffect, useId, useRef } from 'react';

/** Native dialog: κρατά την εστίαση μέσα, κλείνει με Esc, το υπόλοιπο UI μένει ανενεργό. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto border border-line bg-panel p-6 text-bone backdrop:bg-black/70 sm:p-8">
      <header className="mb-6 flex items-center justify-between gap-4"><h2 id={id} className="font-serif text-3xl">{title}</h2><button type="button" aria-label="Κλείσιμο" className="px-2 text-lg text-mute hover:text-bone" onClick={onClose}>✕</button></header>
      {children}
    </dialog>
  );
}
