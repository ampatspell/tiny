import { ErrorCode, hasErrorCode, isErrorCode } from '#lib/errors.js';

/** Whether `body`, an error's (`page.error`), is `assertRole`'s rejection for a token made with another role. */
export const isRoleChangedBody = (body: App.Error | null | undefined): boolean => {
  return hasErrorCode(body, ErrorCode.roleChanged);
};

/** Whether `error`, a rejected remote function's, is `assertRole`'s rejection for a token made with another role. */
export const isRoleChanged = (error: unknown): boolean => {
  return isErrorCode(error, ErrorCode.roleChanged);
};
