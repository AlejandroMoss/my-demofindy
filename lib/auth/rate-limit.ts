import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type RateLimitPolicy = "login" | "register" | "passwordReset";

type Window = Parameters<typeof Ratelimit.slidingWindow>[1];

const POLICIES: Record<RateLimitPolicy, { limit: number; window: Window }> = {
  login: { limit: 5, window: "15 m" },
  register: { limit: 5, window: "1 h" },
  passwordReset: { limit: 3, window: "1 h" },
};

export class RateLimitExceededError extends Error {
  constructor() {
    super("Demasiados intentos. Inténtalo más tarde.");
    this.name = "RateLimitExceededError";
  }
}

let redis: Redis | null | undefined;
const limiters = new Map<RateLimitPolicy, Ratelimit>();

function getRedis(): Redis | null {
  if (redis !== undefined) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  redis = url && token ? new Redis({ url, token }) : null;
  return redis;
}

function getLimiter(policy: RateLimitPolicy, client: Redis): Ratelimit {
  let limiter = limiters.get(policy);
  if (!limiter) {
    const { limit, window } = POLICIES[policy];
    limiter = new Ratelimit({
      redis: client,
      limiter: Ratelimit.slidingWindow(limit, window),
      prefix: `findy:ratelimit:${policy}`,
    });
    limiters.set(policy, limiter);
  }
  return limiter;
}

/**
 * Aplica la política a cada identificador (por ejemplo, email e IP).
 * - Lanza RateLimitExceededError si algún identificador supera el límite.
 * - Sin Upstash configurado: en desarrollo no limita; en producción falla cerrado.
 */
export async function enforceRateLimit(policy: RateLimitPolicy, identifiers: string[]): Promise<void> {
  const client = getRedis();
  if (!client) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Limitación de intentos no configurada (UPSTASH_REDIS_REST_URL/TOKEN).");
    }
    return;
  }

  const limiter = getLimiter(policy, client);
  for (const identifier of identifiers) {
    const result = await limiter.limit(identifier);
    if (!result.success) {
      throw new RateLimitExceededError();
    }
  }
}
