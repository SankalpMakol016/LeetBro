export interface Logger {
  debug(message: string): void;
  info(message: string): void;
  warn(message: string): void;
  error(message: string, error?: unknown): void;
}

/** Logger that appends timestamped lines to an output channel sink. */
export class OutputLogger implements Logger {
  constructor(private readonly append: (line: string) => void) {}

  debug(message: string): void {
    this.append(`[${timestamp()}] [debug] ${message}`);
  }

  info(message: string): void {
    this.append(`[${timestamp()}] [info] ${message}`);
  }

  warn(message: string): void {
    this.append(`[${timestamp()}] [warn] ${message}`);
  }

  error(message: string, error?: unknown): void {
    this.append(`[${timestamp()}] [error] ${message}`);
    if (error !== undefined) {
      this.append(describeForLog(error));
    }
  }
}

/** Logger that discards everything (used in tests). */
export const silentLogger: Logger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

function timestamp(): string {
  return new Date().toISOString();
}

function describeForLog(error: unknown): string {
  if (error instanceof Error) {
    return error.stack ?? error.message;
  }
  return String(error);
}