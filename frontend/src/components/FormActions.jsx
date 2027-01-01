import { Loader2 } from 'lucide-react';

export default function FormActions({ saving, label, onCancel }) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      {onCancel && <button type="button" onClick={onCancel} className="btn-ghost">Cancelar</button>}
      <button type="submit" disabled={saving} className="btn-primary">
        {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {label}
      </button>
    </div>
  );
}
