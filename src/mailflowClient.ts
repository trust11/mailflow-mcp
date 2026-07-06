// Thin HTTP client for the MailFlow REST API. Holds the session cookie
// obtained via POST /api/auth/login and re-authenticates once on a 401.

export interface MailflowClientConfig {
  baseUrl: string;
  username: string;
  password: string;
  allowInsecureTls?: boolean;
  /** Per-request timeout in ms. Some MailFlow endpoints (e.g. IMAP sync triggers)
   * can block far longer than a normal API call. Default 30s. */
  requestTimeoutMs?: number;
}

export class MailflowClient {
  private cookie: string | null = null;

  constructor(private readonly config: MailflowClientConfig) {
    if (config.allowInsecureTls) {
      // Only ever set for local self-signed dev instances (documented in .env.example).
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
    }
  }

  private async login(): Promise<void> {
    const res = await fetch(`${this.config.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: this.config.username, password: this.config.password }),
    });
    if (!res.ok) {
      throw new Error(`MailFlow login failed: ${res.status}`);
    }
    const setCookie = res.headers.get('set-cookie');
    if (!setCookie) {
      throw new Error('MailFlow login succeeded but no session cookie was returned');
    }
    this.cookie = setCookie.split(';')[0];
  }

  async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    if (!this.cookie) {
      await this.login();
    }
    const doFetch = async () =>
      fetch(`${this.config.baseUrl}${path}`, {
        ...init,
        headers: {
          ...(init.headers ?? {}),
          'Content-Type': 'application/json',
          Cookie: this.cookie ?? '',
        },
        signal: AbortSignal.timeout(this.config.requestTimeoutMs ?? 30_000),
      });

    let res = await doFetch();
    if (res.status === 401) {
      await this.login();
      res = await doFetch();
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`MailFlow API error ${res.status} on ${path}: ${body.slice(0, 300)}`);
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }
}
