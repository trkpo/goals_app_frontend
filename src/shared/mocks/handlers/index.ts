import { authHandlers } from './auth';
import { feedHandlers } from './feed';
import { goalHandlers } from './goals';
import { notificationHandlers } from './notifications';
import { profileHandlers } from './profiles';

export const handlers = [
  ...authHandlers,
  ...profileHandlers,
  ...goalHandlers,
  ...feedHandlers,
  ...notificationHandlers,
];
