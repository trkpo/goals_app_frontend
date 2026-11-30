import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Input } from '../Input/Input';
import { FormField } from './FormField';

describe('FormField', () => {
  it('connects the label and the error with the input', () => {
    render(
      <FormField label="E-mail" htmlFor="email" error="Некорректный адрес">
        <Input id="email" />
      </FormField>,
    );

    const input = screen.getByLabelText('E-mail');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Некорректный адрес');
  });
});
