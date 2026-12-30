import { describe, expect, it } from 'vitest';
import { ApiError, fromDbError } from '../src/middleware/errors.js';

describe('fromDbError', () => {
  it('keeps the code, detail and status of a database error', () => {
    const error = fromDbError({ message: 'PLAN_LIMIT_REACHED', details: '{"limit":3}' }, 404);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'PLAN_LIMIT_REACHED', status: 404, detail: { limit: 3 } });
  });

  it.each([null, undefined, 'not json'])('keeps only the code when details is %s', (details) => {
    expect(fromDbError({ message: 'NOT_FOUND', details })).toMatchObject({
      code: 'NOT_FOUND',
      status: 400,
      detail: undefined,
    });
  });

  it('turns any other database error into a plain Error, which answers 500', () => {
    const error = fromDbError({ message: 'duplicate key value violates unique constraint' });

    expect(error).not.toBeInstanceOf(ApiError);
    expect(error.message).toBe('duplicate key value violates unique constraint');
  });
});
