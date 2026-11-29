import type { FieldValues, Path, UseFormSetError, UseFormSetFocus } from 'react-hook-form';

export const applyServerErrors = <T extends FieldValues>(
  setError: UseFormSetError<T>,
  setFocus: UseFormSetFocus<T>,
  fieldErrors: Record<string, string>,
) => {
  const entries = Object.entries(fieldErrors);

  entries.forEach(([field, message]) => {
    setError(field as Path<T>, { type: 'server', message });
  });

  const firstEntry = entries.at(0);

  if (firstEntry) {
    setFocus(firstEntry[0] as Path<T>);
  }
};
