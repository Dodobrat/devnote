import type { ParseKeysWithoutVariables } from "i18next";
import {
  ArchiveIcon,
  BookmarkIcon,
  BookOpenIcon,
  BriefcaseIcon,
  BugIcon,
  CalendarIcon,
  CodeXmlIcon,
  DatabaseIcon,
  GlobeIcon,
  HouseIcon,
  KeyRoundIcon,
  LightbulbIcon,
  ListTodoIcon,
  type LucideIcon,
  RocketIcon,
  ServerIcon,
  StarIcon,
  TerminalIcon,
  UsersIcon,
} from "lucide-react";

import type {
  Appearance,
  ItemColor,
  ItemIcon as ItemIconName,
} from "~/schemas/notes/appearance";

export const ITEM_ICONS = {
  archive: { Icon: ArchiveIcon, label: "appearanceIconArchive" },
  book: { Icon: BookOpenIcon, label: "appearanceIconBook" },
  bookmark: { Icon: BookmarkIcon, label: "appearanceIconBookmark" },
  briefcase: { Icon: BriefcaseIcon, label: "appearanceIconBriefcase" },
  bug: { Icon: BugIcon, label: "appearanceIconBug" },
  calendar: { Icon: CalendarIcon, label: "appearanceIconCalendar" },
  code: { Icon: CodeXmlIcon, label: "appearanceIconCode" },
  database: { Icon: DatabaseIcon, label: "appearanceIconDatabase" },
  globe: { Icon: GlobeIcon, label: "appearanceIconGlobe" },
  home: { Icon: HouseIcon, label: "appearanceIconHome" },
  key: { Icon: KeyRoundIcon, label: "appearanceIconKey" },
  lightbulb: { Icon: LightbulbIcon, label: "appearanceIconLightbulb" },
  list: { Icon: ListTodoIcon, label: "appearanceIconList" },
  rocket: { Icon: RocketIcon, label: "appearanceIconRocket" },
  server: { Icon: ServerIcon, label: "appearanceIconServer" },
  star: { Icon: StarIcon, label: "appearanceIconStar" },
  terminal: { Icon: TerminalIcon, label: "appearanceIconTerminal" },
  users: { Icon: UsersIcon, label: "appearanceIconUsers" },
} as const satisfies Record<
  ItemIconName,
  { Icon: LucideIcon; label: ParseKeysWithoutVariables }
>;

// Each has a contrast of at least 3:1 with the sidebar and its highlighted items, in the light and the dark theme.
// Important, as the selected item of a command list has a color for its icons.
export const ITEM_COLORS = {
  red: { className: "text-red-500!", label: "appearanceColorRed" },
  orange: { className: "text-orange-600!", label: "appearanceColorOrange" },
  green: { className: "text-emerald-600!", label: "appearanceColorGreen" },
  teal: { className: "text-cyan-600!", label: "appearanceColorTeal" },
  blue: { className: "text-blue-500!", label: "appearanceColorBlue" },
  violet: { className: "text-violet-500!", label: "appearanceColorViolet" },
  pink: { className: "text-pink-500!", label: "appearanceColorPink" },
} as const satisfies Record<
  ItemColor,
  { className: string; label: ParseKeysWithoutVariables }
>;

// The icon of a note or a folder: the one the user picked, or `DefaultIcon`, in the color they picked.
export function ItemIcon({
  item: { icon, color },
  DefaultIcon,
}: {
  item: Appearance;
  DefaultIcon: LucideIcon;
}) {
  const Icon = icon ? ITEM_ICONS[icon].Icon : DefaultIcon;
  return <Icon className={color ? ITEM_COLORS[color].className : undefined} />;
}
