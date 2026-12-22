import { cn } from "cn";
import { TagIcon } from "lucide-react";

import { Badge } from "~/components/ui/badge";

type TagListProps = { tags: readonly string[]; className?: string };

export function TagList({ tags, className }: TagListProps) {
  if (tags.length === 0) return null;

  return (
    <span className={cn("flex flex-wrap items-start gap-1", className)}>
      {tags.map((tag) => (
        <Badge key={tag} variant="outline">
          <TagIcon data-icon="inline-start" />
          {tag}
        </Badge>
      ))}
    </span>
  );
}
