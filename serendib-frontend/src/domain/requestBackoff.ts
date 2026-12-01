/** Back off reads after transient failures; never bypass a server Retry-After. */
export class RequestBackoff {
  private failures = 0;
  private until = 0;
  private readonly clock: () => number;
  constructor(clock: () => number = Date.now) { this.clock = clock; }
  get retryAt() { return this.until; }
  get ready() { return this.clock() >= this.until; }
  succeed() { this.failures = 0; this.until = 0; }
  fail(retryAfter: string | null = null) {
    this.failures += 1;
    const now = this.clock();
    const seconds = retryAfter !== null && /^\d+(?:\.\d+)?$/.test(retryAfter.trim()) ? Number(retryAfter) : NaN;
    const date = retryAfter && !Number.isFinite(seconds) ? Date.parse(retryAfter) : NaN;
    const serverDelay = Number.isFinite(seconds) ? seconds * 1000 : date - now;
    const fallback = Math.min(180000, 15000 * 2 ** Math.min(this.failures - 1, 4));
    // Invalid/past headers use exponential fallback; valid server deadlines are respected.
    this.until = now + (Number.isFinite(serverDelay) && serverDelay > 0 ? serverDelay : fallback);
    return this.until;
  }
}
