import { describe, expect, it } from 'vitest';
import { ApiFailure, getFieldErrors, shouldRetry, unwrap } from './errors';

describe('api errors', () => {
  it('maps a server field error to a form field', () => {
    const failure = new ApiFailure({
      message: 'Некорректный адрес',
      status: 400,
      code: 'INVALID_EMAIL',
      field: 'email',
    });

    expect(getFieldErrors(failure)).toEqual({ email: 'Некорректный адрес' });
  });

  it('does not retry client errors', () => {
    const failure = new ApiFailure({
      message: 'Ошибка',
      status: 422,
      code: 'INVALID_CODE',
    });

    expect(shouldRetry(0, failure)).toBe(false);
  });

  it('retries network and server errors', () => {
    expect(shouldRetry(0, ApiFailure.network())).toBe(true);
    expect(shouldRetry(0, ApiFailure.fromResponse(new Response(null, { status: 503 })))).toBe(true);
  });

  it('throws a typed failure for an error response', () => {
    const response = new Response(null, { status: 422 });
    const payload = {
      code: 'INVALID_CODE' as const,
      message: 'Код подтверждения некорректный',
      field: 'code',
      request_id: 'request-id',
    };

    expect(() => unwrap({ error: payload, response })).toThrow(ApiFailure);
  });

  it('returns response data', () => {
    expect(unwrap({ data: { ok: true }, response: new Response(null, { status: 200 }) })).toEqual({
      ok: true,
    });
  });
});
