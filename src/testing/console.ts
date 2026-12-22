import { afterEach, beforeEach } from "vitest";

let allowedPatterns: RegExp[] = [];
let unexpectedMessages: string[] = [];

// For a test that makes a library warn on purpose: the matching `console.warn` and `console.error` calls are dropped
// and do not fail it. Holds for the current test only.
export function allowConsole(pattern: RegExp) {
  allowedPatterns.push(pattern);
}

// Every other warning or error fails the test that logged it, so it gets fixed or allowed instead of scrolling past.
// It is still printed in full.
export function failOnUnexpectedConsole() {
  for (const level of ["error", "warn"] as const) {
    const log = console[level];
    console[level] = (...args: unknown[]) => {
      const message = String(args[0]);
      if (allowedPatterns.some((pattern) => pattern.test(message))) return;
      unexpectedMessages.push(`console.${level}: ${message.split("\n")[0]}`);
      log(...args);
    };
  }

  beforeEach(() => {
    allowedPatterns = [];
    unexpectedMessages = [];
  });
  afterEach(() => {
    if (unexpectedMessages.length > 0)
      throw new Error(
        `Unexpected console output (fix it, or \`allowConsole\` it):\n${unexpectedMessages.join("\n")}`,
      );
  });
}
