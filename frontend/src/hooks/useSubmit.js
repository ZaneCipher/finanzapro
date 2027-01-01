import { useState } from 'react';
import { getErrorMessage } from '../services/api.js';

// Estado común de los formularios: guardando, error y envío
export default function useSubmit(action) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return { saving, error, submit };
}
