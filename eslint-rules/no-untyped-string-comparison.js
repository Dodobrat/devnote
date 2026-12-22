import { ESLintUtils } from "@typescript-eslint/utils";
import ts from "typescript";

// A string literal compared with a value typed as plain `string` is not checked by TypeScript: a typo or a renamed
// value still compiles. Compare with a value typed as a union of literals, or a constant, instead.
const isLiteralString = (node) =>
  (node.type === "Literal" && typeof node.value === "string") ||
  (node.type === "TemplateLiteral" && node.expressions.length === 0);

const literalValue = (node) =>
  node.type === "Literal" ? node.value : node.quasis[0].value.cooked;

const hasWideString = (type) =>
  (type.isUnion() ? type.types : [type]).some(
    (part) =>
      (part.flags & ts.TypeFlags.String) !== 0 ||
      (part.isIntersection() &&
        part.types.some((inner) => (inner.flags & ts.TypeFlags.String) !== 0)),
  );

export const noUntypedStringComparison = ESLintUtils.RuleCreator.withoutDocs({
  meta: {
    type: "problem",
    schema: [],
    messages: {
      untyped:
        'Comparing "{{value}}" with a plain `string` is not type-checked. Type the value as a union of literals (a zod enum, `as const` list) or compare through a typed helper or constant.',
    },
  },
  defaultOptions: [],
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const check = (literal, other) => {
      // An empty check is no enum value.
      if (literalValue(literal) === "") return;
      if (hasWideString(services.getTypeAtLocation(other))) {
        context.report({
          node: literal,
          messageId: "untyped",
          data: { value: literalValue(literal) },
        });
      }
    };
    return {
      BinaryExpression(node) {
        if (!["===", "!==", "==", "!="].includes(node.operator)) return;
        if (isLiteralString(node.right) && !isLiteralString(node.left))
          check(node.right, node.left);
        else if (isLiteralString(node.left) && !isLiteralString(node.right))
          check(node.left, node.right);
      },
      SwitchStatement(node) {
        for (const switchCase of node.cases) {
          if (switchCase.test && isLiteralString(switchCase.test))
            check(switchCase.test, node.discriminant);
        }
      },
    };
  },
});
