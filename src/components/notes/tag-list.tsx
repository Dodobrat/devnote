import { TagIcon } from "lucide-react";

import { Badge } from "~/components/ui/badge";

export function TagList({ tags }: { tags: readonly string[] }) {
  if (tags.length === 0) return null;

  return (
    <span className="flex flex-wrap items-start gap-1">
      {tags.map((tag) => (
        <Badge key={tag} variant="outline">
          <TagIcon data-icon="inline-start" />
          {tag}
        </Badge>
      ))}
    </span>
  );
}
