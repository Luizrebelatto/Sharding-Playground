const TIMEOUT_MS = 3000;
const MAX_RETRIES = 1;
const RETRY_DELAY_MS = 500;

export type ShardError = Error & {
  statusCode: number;
};

export function createShardError(
  statusCode: number,
  message: string
): ShardError {
  return Object.assign(new Error(message), {
    name: "ShardError",
    statusCode,
  });
}

export function isShardError(
  error: unknown
): error is ShardError {
  return (
    error instanceof Error &&
    error.name === "ShardError" &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  );
}

export async function requestShard<T = unknown>(
  shardId: number,
  url: string,
  endpoint: string,
  options: RequestInit = {}
) {
  const method = options.method ?? "GET";

  const maxAttempts =
    method === "GET" ? MAX_RETRIES + 1 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const signal = AbortSignal.timeout(TIMEOUT_MS);

    try {
      const response = await fetch(`${url}${endpoint}`, {
        ...options,
        signal,
      });

      if ([502, 503, 504].includes(response.status)) {
        throw createShardError(
          response.status,
          `Shard ${shardId} returned ${response.status}`
        );
      }

      const data = (await response.json()) as T;

      return {
        status: response.status,
        data,
      };
    } catch (error) {
      const shardError = isShardError(error)
        ? error
        : createShardError(
            signal.aborted
              ? 504
              : error instanceof SyntaxError
                ? 502
                : 503,
            signal.aborted
              ? `Shard ${shardId} timed out`
              : `Communication with shard ${shardId} failed`
          );

      console.warn({
        shardId,
        attempt,
        maxAttempts,
        message: shardError.message,
      });

      if (attempt === maxAttempts) {
        throw shardError;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, RETRY_DELAY_MS)
      );
    }
  }

  throw createShardError(503, `Shard ${shardId} unavailable`);
}