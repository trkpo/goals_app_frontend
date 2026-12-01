import { HttpResponse } from 'msw';

export const API = '*/api/v1';

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const passwordPattern = /^(?=.*\d)(?=.*[A-Z])[\x21-\x7e]{8,32}$/;

export const errorResponse = (
  status: number,
  code: string,
  message: string,
  field: string | null = null,
) =>
  HttpResponse.json(
    {
      code,
      message,
      field,
      request_id: 'mock-request-id',
    },
    { status },
  );

export const readJson = async (request: Request) => {
  try {
    return (await request.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
};
