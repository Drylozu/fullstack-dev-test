export type DatabaseUnreachable = { readonly type: 'DATABASE_UNREACHABLE' };

export const databaseUnreachable = (): DatabaseUnreachable => ({ type: 'DATABASE_UNREACHABLE' });
