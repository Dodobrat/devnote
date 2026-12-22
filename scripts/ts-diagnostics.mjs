// Every TypeScript diagnostic an editor shows, suggestions included ("'await' has no effect on the type of this
// expression"), which `tsc` never reports. Usage: node scripts/ts-diagnostics.mjs [path filter...]
import path from "node:path";
import ts from "typescript";

const filters = process.argv.slice(2).map((filter) => path.resolve(filter));
const configPath = ts.findConfigFile(process.cwd(), ts.sys.fileExists);
const { config } = ts.readConfigFile(configPath, ts.sys.readFile);
const { options, fileNames } = ts.parseJsonConfigFileContent(
  config,
  ts.sys,
  path.dirname(configPath),
);

const service = ts.createLanguageService(
  {
    getCompilationSettings: () => options,
    getScriptFileNames: () => fileNames,
    getScriptVersion: () => "0",
    getScriptSnapshot: (fileName) => {
      const text = ts.sys.readFile(fileName);
      return text === undefined
        ? undefined
        : ts.ScriptSnapshot.fromString(text);
    },
    getCurrentDirectory: () => process.cwd(),
    getDefaultLibFileName: ts.getDefaultLibFilePath,
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
    directoryExists: ts.sys.directoryExists,
    getDirectories: ts.sys.getDirectories,
  },
  ts.createDocumentRegistry(),
);

const files = fileNames.filter(
  (fileName) =>
    !fileName.includes("/node_modules/") &&
    (filters.length === 0 ||
      filters.some((filter) => fileName.startsWith(filter))),
);

const categories = {
  [ts.DiagnosticCategory.Error]: "error",
  [ts.DiagnosticCategory.Warning]: "warning",
  [ts.DiagnosticCategory.Suggestion]: "suggestion",
  [ts.DiagnosticCategory.Message]: "message",
};

let count = 0;
for (const fileName of files) {
  const diagnostics = [
    ...service.getSyntacticDiagnostics(fileName),
    ...service.getSemanticDiagnostics(fileName),
    ...service.getSuggestionDiagnostics(fileName),
  ];
  for (const diagnostic of diagnostics) {
    const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(
      diagnostic.start ?? 0,
    );
    const message = ts.flattenDiagnosticMessageText(
      diagnostic.messageText,
      "\n",
    );
    console.log(
      `${path.relative(process.cwd(), fileName)}:${line + 1}:${character + 1} ${categories[diagnostic.category]} TS${diagnostic.code}: ${message}`,
    );
    count++;
  }
}

console.log(`${count} diagnostics in ${files.length} files`);
process.exitCode = count > 0 ? 1 : 0;
