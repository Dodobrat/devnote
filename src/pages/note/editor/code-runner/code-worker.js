// Runs the code of a block. Loaded as text (`?raw`) and started in the sandbox of run-code.ts, so it cannot import anything.

const MAX_OUTPUTS = 100;
const MAX_TEXT_LENGTH = 2000;
const MAX_ITEMS = 50;
const MAX_DEPTH = 4;

const AsyncFunction = (async () => {}).constructor;

// A value as a console shows it, on one line.
const inspect = (value, parents = []) => {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "function") return `ƒ ${value.name || "()"}`;
  if (typeof value !== "object" || value === null)
    return Object.is(value, -0) ? "-0" : String(value);
  if (value instanceof Error || value instanceof RegExp) return String(value);
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? String(value) : value.toISOString();
  if (parents.includes(value)) return "[Circular]";

  const isList = Array.isArray(value) || ArrayBuffer.isView(value);
  if (parents.length >= MAX_DEPTH) return isList ? "[…]" : "{…}";

  const inspectInner = (inner) => inspect(inner, [...parents, value]);
  const join = (items, inspectItem) => {
    const shown = items.slice(0, MAX_ITEMS).map(inspectItem);
    if (items.length > MAX_ITEMS) shown.push("…");
    return shown.join(", ");
  };
  const name = Object.getPrototypeOf(value)?.constructor?.name ?? "";
  const prefix = ["", "Object", "Array"].includes(name) ? "" : `${name} `;

  if (value instanceof Map) {
    const entries = join(
      [...value],
      ([key, inner]) => `${inspectInner(key)} => ${inspectInner(inner)}`,
    );
    return `${prefix}{${entries}}`;
  }
  if (value instanceof Set)
    return `${prefix}{${join([...value], inspectInner)}}`;
  if (isList && !(value instanceof DataView)) {
    // Not `map` on the list itself: it skips the holes of an array, and a typed array only takes numbers.
    const items = Array.from(value.slice(0, MAX_ITEMS + 1));
    return `${prefix}[${join(items, inspectInner)}]`;
  }
  const properties = join(Object.keys(value), (key) => {
    const label = /^[\w$]+$/.test(key) ? key : JSON.stringify(key);
    return `${label}: ${inspectInner(value[key])}`;
  });
  return properties ? `${prefix}{ ${properties} }` : `${prefix}{}`;
};

// A getter or a proxy can throw when it is read.
const inspectSafely = (value) => {
  try {
    return inspect(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
};

self.onmessage = async ({ data: { script, errorLine }, ports: [port] }) => {
  let currentLine = errorLine;
  let outputCount = 0;

  const send = (line, kind, text) => {
    outputCount += 1;
    if (outputCount > MAX_OUTPUTS + 1) return;
    const output =
      outputCount > MAX_OUTPUTS
        ? { line, kind: "log", text: "…" }
        : { line, kind, text: text.slice(0, MAX_TEXT_LENGTH) };
    port.postMessage({ type: "output", output });
  };
  const sendError = (error) =>
    send(
      currentLine,
      "error",
      error instanceof Error
        ? String(error)
        : `Uncaught ${inspectSafely(error)}`,
    );

  // What is not shown in the note (`time`, `group`) goes to the console of the browser.
  const createConsole = (line) => {
    const show =
      (kind) =>
      (...values) =>
        send(
          line,
          kind,
          values
            .map((value) =>
              typeof value === "string" ? value : inspectSafely(value),
            )
            .join(" "),
        );
    const log = show("log");
    return {
      ...console,
      log,
      info: log,
      debug: log,
      warn: log,
      dir: log,
      table: log,
      error: show("error"),
    };
  };

  // Errors of what still runs after the last statement: timers, and promises nothing waits for.
  self.addEventListener("error", (event) => {
    event.preventDefault();
    sendError(event.error ?? event.message);
  });
  self.addEventListener("unhandledrejection", (event) => {
    event.preventDefault();
    sendError(event.reason);
  });

  try {
    // The names that `markLines` in run-code.ts writes in the code.
    const run = new AsyncFunction(
      "__at",
      "__result",
      "__console",
      "console",
      script,
    );
    await run(
      (line) => {
        currentLine = line;
      },
      (line, value) => {
        if (value !== undefined) send(line, "result", inspectSafely(value));
      },
      createConsole,
      createConsole(errorLine),
    );
  } catch (error) {
    sendError(error);
  }
  port.postMessage({ type: "done" });
};
