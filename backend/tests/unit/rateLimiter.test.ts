import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const instanceMock = {
  zremrangebyscore: vi.fn(),
  zcard: vi.fn(),
  zrange: vi.fn(),
  zadd: vi.fn(),
  expire: vi.fn(),
  on: vi.fn(),
};

vi.mock("ioredis", () => {
  return {
    __esModule: true,
    Redis: class {
      constructor() {}
      zremrangebyscore = instanceMock.zremrangebyscore;
      zcard = instanceMock.zcard;
      zrange = instanceMock.zrange;
      zadd = instanceMock.zadd;
      expire = instanceMock.expire;
      on = instanceMock.on;
    },
  };
});

function makeReq(ip = "127.0.0.1", userId?: string) {
  return {
    ip,
    user: userId ? { id: userId } : undefined,
  } as unknown as Request;
}

function makeRes() {
  const status = vi.fn().mockReturnThis();
  const json = vi.fn().mockReturnThis();
  return { status, json };
}

async function loadLimiter(redisUrl: string | undefined) {
  vi.resetModules();
  if (redisUrl) {
    process.env.REDIS_URL = redisUrl;
  } else {
    delete process.env.REDIS_URL;
  }
  const mod = await import("../../src/middleware/rateLimiter.js");
  return mod.createRateLimiter;
}

beforeEach(() => {
  vi.clearAllMocks();
  instanceMock.zremrangebyscore.mockResolvedValue(0);
  instanceMock.zcard.mockResolvedValue(0);
  instanceMock.zadd.mockResolvedValue(0);
  instanceMock.expire.mockResolvedValue(0);
});

afterEach(() => {
  delete process.env.REDIS_URL;
  vi.resetModules();
});

describe("createRateLimiter (in-memory fallback)", () => {
  it("allows requests under the limit", async () => {
    const createRateLimiter = await loadLimiter(undefined);
    const limiter = createRateLimiter({ windowMs: 10_000, max: 5 });
    const req = makeReq("1.2.3.4");
    const res = makeRes();
    const next = vi.fn();

    for (let i = 0; i < 5; i++) {
      await limiter(req, res, next);
    }
    expect(next).toHaveBeenCalledTimes(5);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("blocks requests over the limit with 429 and retryAfterMs", async () => {
    const createRateLimiter = await loadLimiter(undefined);
    const limiter = createRateLimiter({ windowMs: 10_000, max: 2 });
    const req = makeReq("1.2.3.4");
    const res = makeRes();
    const next = vi.fn();

    await limiter(req, res, next);
    await limiter(req, res, next);
    await limiter(req, res, next);

    expect(next).toHaveBeenCalledTimes(2);
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Rate limit exceeded", retryAfterMs: expect.any(Number) })
    );
  });

  it("tracks keys independently", async () => {
    const createRateLimiter = await loadLimiter(undefined);
    const limiter = createRateLimiter({ windowMs: 10_000, max: 1 });
    const reqA = makeReq("1.1.1.1");
    const reqB = makeReq("2.2.2.2");
    const resA = makeRes();
    const resB = makeRes();
    const nextA = vi.fn();
    const nextB = vi.fn();

    await limiter(reqA, resA, nextA);
    await limiter(reqA, resA, nextA);
    await limiter(reqB, resB, nextB);

    expect(nextA).toHaveBeenCalledTimes(1);
    expect(resA.status).toHaveBeenCalledWith(429);
    expect(nextB).toHaveBeenCalledTimes(1);
    expect(resB.status).not.toHaveBeenCalled();
  });

  it("uses a custom key generator", async () => {
    const createRateLimiter = await loadLimiter(undefined);
    const limiter = createRateLimiter({
      windowMs: 10_000,
      max: 1,
      keyGenerator: (req) => (req as { user?: { id: string } }).user?.id ?? req.ip ?? "anon",
    });
    const req = makeReq("9.9.9.9", "user-1");
    const res = makeRes();
    const next = vi.fn();

    await limiter(req, res, next);
    await limiter(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(429);
  });
});

describe("createRateLimiter (Redis path)", () => {
  it("blocks when Redis reports count at max", async () => {
    const createRateLimiter = await loadLimiter("redis://localhost:6379");
    vi.mocked(instanceMock.zcard).mockResolvedValue(5);
    vi.mocked(instanceMock.zrange).mockResolvedValue(["0", "1000"]);
    const limiter = createRateLimiter({ windowMs: 10_000, max: 5 });
    const req = makeReq("1.2.3.4");
    const res = makeRes();
    const next = vi.fn();

    await limiter(req, res, next);
    expect(res.status).toHaveBeenCalledWith(429);
    expect(next).not.toHaveBeenCalled();
  });
});
