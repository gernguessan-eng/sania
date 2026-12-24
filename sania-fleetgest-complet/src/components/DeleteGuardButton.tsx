import type { ReactNode } from 'react';
import { Trash2 } from 'lucide-react';

interface Props {
  /** Conservés pour rester compatible avec les autres écrans ; ignorés dans la démo. */
  module?: string;
  recordId?: string;
  /** Description lisible de ce qui va être supprimé, ex: "le véhicule AA-123-BC" */
  label: string;
  onDelete: () => void;
  className?: string;
  title?: string;
  size?: 'sm' | 'md';
  children?: ReactNode;
  forceDirect?: boolean;
}

/** Version démo : suppression directe après confirmation (pas de demande de validation). */
export default function DeleteGuardButton({ label, onDelete, className, title, size = 'sm', children }: Props) {
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (confirm(`Supprimer ${label} ? Cette action est irréversible.`)) onDelete();
      }}
      title={title || 'Supprimer'}
      className={className || 'p-1 text-slate-400 hover:text-red-600'}
    >
      {children || <Trash2 className={iconSize} />}
    </button>
  );
}
