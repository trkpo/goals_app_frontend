import { authHandlers } from './auth';
import { goalHandlers } from './goals';
import { profileHandlers } from './profiles';

export const handlers = [...authHandlers, ...profileHandlers, ...goalHandlers];
