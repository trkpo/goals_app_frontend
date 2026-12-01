import { authHandlers } from './auth';
import { feedHandlers } from './feed';
import { goalHandlers } from './goals';
import { profileHandlers } from './profiles';

export const handlers = [...authHandlers, ...profileHandlers, ...goalHandlers, ...feedHandlers];
