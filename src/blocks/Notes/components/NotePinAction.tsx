import { PinIcon, PinOffIcon } from "lucide-react";

import { DropdownMenu } from "~/components/ui";
import { usePinNote, useUnpinNote } from "~/hooks/query";
import { type NoteSchemaType } from "~/types/notes";

export function NotPinActionDropdownItem({ note }: { note: NoteSchemaType }) {
  const pinMutation = usePinNote();
  const unpinMutation = useUnpinNote();

  if (note.isPinned) {
    return (
      <DropdownMenu.Item onClick={() => unpinMutation.mutate(note.id)}>
        <PinOffIcon className="text-muted-foreground" />
        <span>Unpin</span>
      </DropdownMenu.Item>
    );
  }

  return (
    <DropdownMenu.Item onClick={() => pinMutation.mutate(note.id)}>
      <PinIcon className="text-muted-foreground" />
      <span>Pin</span>
    </DropdownMenu.Item>
  );
}
