import { createContext, useContext } from 'react';

interface FieldContextValue {
  errorId?: string;
  hasError: boolean;
}

const defaultFieldContext: FieldContextValue = {
  hasError: false,
};

export const FieldContext = createContext<FieldContextValue>(defaultFieldContext);

export const useFieldContext = () => useContext(FieldContext);
