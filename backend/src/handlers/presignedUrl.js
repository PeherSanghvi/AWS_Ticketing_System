import { randomUUID } from 'node:crypto';
import { store as realStore } from '../lib/store.js';
import { getUser } from '../lib/auth.js';
import { ok, parseBody, handleError } from '../lib/http.js';
import { validatePresignedRequest, MAX_FILE_SIZE } from '../lib/validation.js';

export function createHandler(store) {
  return async (event) => {
    try {
      const user = getUser(event);
      const { fileName, contentType } = validatePresignedRequest(parseBody(event));
      const key = `uploads/${user.id}/${randomUUID()}-${fileName}`;
      const { url, fields } = await store.createPresignedPost({ key, contentType, maxSize: MAX_FILE_SIZE });
      return ok({ url, fields, key, expiresInSeconds: 300 });
    } catch (err) { return handleError(err, 'presignedUrl'); }
  };
}
export const handler = createHandler(realStore);
