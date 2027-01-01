import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { setCurrency } from '../src/utils/format.js';

// El navegador simulado no abre <dialog> como los de verdad
HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
HTMLDialogElement.prototype.close ??= function () { this.open = false; };

afterEach(() => {
  cleanup();
  setCurrency('BOB');
});
