import { describe, expect, it, vi } from 'vitest';
import { applyServerErrors } from './applyServerErrors';

describe('applyServerErrors', () => {
  it('sets a field error and focuses the first invalid field', () => {
    const setError = vi.fn();
    const setFocus = vi.fn();

    applyServerErrors<{ email: string }>(setError, setFocus, {
      email: 'Некорректный адрес',
    });

    expect(setError).toHaveBeenCalledWith('email', {
      type: 'server',
      message: 'Некорректный адрес',
    });
    expect(setFocus).toHaveBeenCalledWith('email');
  });
});
