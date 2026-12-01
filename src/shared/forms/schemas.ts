import { z } from 'zod';

export const REQUIRED_MESSAGE = 'Заполните поле';
export const EMAIL_MESSAGE = 'Некорректный адрес';
export const PASSWORD_MESSAGE =
  'Пароль: 8–32 символа ASCII, минимум одна цифра и одна заглавная буква';
export const NICKNAME_MESSAGE = 'Никнейм должен быть от 2 до 30 символов';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ASCII_PATTERN = /^[\x21-\x7e]+$/;
const DIGIT_PATTERN = /\d/;
const UPPERCASE_PATTERN = /[A-Z]/;

export const emailSchema = z
  .string()
  .trim()
  .min(1, REQUIRED_MESSAGE)
  .max(254, EMAIL_MESSAGE)
  .regex(EMAIL_PATTERN, EMAIL_MESSAGE);

export const passwordSchema = z
  .string()
  .min(1, REQUIRED_MESSAGE)
  .min(8, PASSWORD_MESSAGE)
  .max(32, PASSWORD_MESSAGE)
  .regex(ASCII_PATTERN, PASSWORD_MESSAGE)
  .regex(DIGIT_PATTERN, PASSWORD_MESSAGE)
  .regex(UPPERCASE_PATTERN, PASSWORD_MESSAGE);

export const nicknameSchema = z.string().trim().min(2, NICKNAME_MESSAGE).max(30, NICKNAME_MESSAGE);

export const requiredText = (maxLength?: number) => {
  const schema = z.string().trim().min(1, REQUIRED_MESSAGE);

  return maxLength ? schema.max(maxLength, `Не более ${maxLength} символов`) : schema;
};
