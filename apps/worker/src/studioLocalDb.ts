import type { PoolConfig } from 'pg';

/** Do not pass a URL through to pg: its query parameters can override host. */
export function studioLocalDatabaseConfig(value: string | undefined): PoolConfig {
  const refused = () => new Error('An explicit local PostgreSQL URL without query overrides is required.');
  try {
    const url = new URL(value ?? '');
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.search || url.hash ||
        !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
        !url.username || url.pathname.length < 2) throw refused();
    const port = Number(url.port || 5432);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw refused();
    return { host: url.hostname === '[::1]' ? '::1' : url.hostname, port,
      user: decodeURIComponent(url.username), password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.slice(1)), ssl: false, max: 2 };
  } catch { throw refused(); }
}
