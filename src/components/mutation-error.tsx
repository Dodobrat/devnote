import { QueryError } from "~/components/query-error";

export function MutationError({
  error,
  title,
}: {
  error: unknown;
  title?: string;
}) {
  return (
    <QueryError
      error={error}
      title={title}
      // A long dialog can have it out of view.
      ref={(alert) =>
        alert?.scrollIntoView({ block: "center", behavior: "smooth" })
      }
    />
  );
}
