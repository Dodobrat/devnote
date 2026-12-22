import { exit } from "node:process";
import type { Reporter, TestCase, TestModule } from "vitest/node";

const HUNG_TEST_MS = 60_000;
const CHECK_EVERY_MS = 5_000;

type OpenModule = { lastActivityAt: number; runningTest?: string };

// Fails the run when a test file goes quiet: no test starts or ends in it for too long. Vitest's own `testTimeout` runs in
// the file's page, so a page stuck in a synchronous loop (an endless chain of microtasks included) would keep the run
// waiting forever, without saying where.
export class HungTestReporter implements Reporter {
  #open = new Map<string, OpenModule>();
  #interval?: ReturnType<typeof setInterval>;

  onTestRunStart() {
    this.#interval = setInterval(() => {
      const now = Date.now();
      for (const [file, { lastActivityAt, runningTest }] of this.#open) {
        if (now - lastActivityAt < HUNG_TEST_MS) continue;
        console.error(
          `\nHung test file, nothing reported for ${HUNG_TEST_MS / 1000}s: ${file}${runningTest ? ` > ${runningTest}` : ""}`,
        );
        exit(1);
      }
    }, CHECK_EVERY_MS);
    this.#interval.unref();
  }

  onTestRunEnd() {
    clearInterval(this.#interval);
    this.#open.clear();
  }

  onTestModuleStart(module: TestModule) {
    this.#open.set(module.relativeModuleId, { lastActivityAt: Date.now() });
  }

  onTestModuleEnd(module: TestModule) {
    this.#open.delete(module.relativeModuleId);
  }

  onTestCaseReady(test: TestCase) {
    this.#open.set(test.module.relativeModuleId, {
      lastActivityAt: Date.now(),
      runningTest: test.fullName,
    });
  }

  onTestCaseResult(test: TestCase) {
    this.#open.set(test.module.relativeModuleId, {
      lastActivityAt: Date.now(),
    });
  }
}
