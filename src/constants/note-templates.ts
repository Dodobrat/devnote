import type { ParseKeysWithoutVariables } from "i18next";

import type { ItemIcon } from "~/schemas/notes/appearance";

// The templates every user has. Their ids are in addresses, next to the ids of the user's own templates.
export const BUILT_IN_TEMPLATES = [
  {
    id: "meeting",
    label: "templateMeeting",
    icon: "users",
    text: "# Meeting\n\n## Agenda\n\n- \n\n## Decisions\n\n1. \n\n## Next steps\n\n- [ ] \n",
  },
  {
    id: "bug",
    label: "templateBug",
    icon: "bug",
    text: "# Bug\n\n## Steps to reproduce\n\n1. \n\n## Expected\n\n## Actual\n\n## Environment\n\n- Version: \n- Browser: \n\n## Logs\n\n```\n\n```\n",
  },
  {
    id: "decision",
    label: "templateDecision",
    icon: "lightbulb",
    text: "# Decision\n\n**Status:** proposed\n\n## Context\n\n## Options\n\n1. \n\n## Decision\n\n## Consequences\n\n- \n",
  },
  {
    id: "todo",
    label: "templateTodo",
    icon: "list",
    text: "# To do\n\n## Now\n\n- [ ] \n\n## Next\n\n- [ ] \n\n## Later\n\n- [ ] \n",
  },
] as const satisfies readonly {
  id: string;
  label: ParseKeysWithoutVariables;
  icon: ItemIcon;
  text: string;
}[];
