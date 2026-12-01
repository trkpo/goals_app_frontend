import { describe, expect, it } from 'vitest';
import { EMAIL_MESSAGE, PASSWORD_MESSAGE, emailSchema, passwordSchema } from './schemas';

describe('emailSchema', () => {
  it('accepts a valid address', () => {
    expect(emailSchema.safeParse('user@example.com').success).toBe(true);
  });

  it('rejects an invalid address', () => {
    const result = emailSchema.safeParse('user@');

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(EMAIL_MESSAGE);
  });
});

describe('passwordSchema', () => {
  it('accepts a password with the required characters', () => {
    expect(passwordSchema.safeParse('Secret123').success).toBe(true);
  });

  it('rejects a password without an uppercase letter', () => {
    const result = passwordSchema.safeParse('secret123');

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(PASSWORD_MESSAGE);
  });

  it('rejects a password with non-ASCII characters', () => {
    expect(passwordSchema.safeParse('Секрет123A').success).toBe(false);
  });

  it('rejects a password with a space', () => {
    expect(passwordSchema.safeParse('Secret 123').success).toBe(false);
  });
});
