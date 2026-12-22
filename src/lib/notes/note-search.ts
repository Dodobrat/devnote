// Whether the title of a note or the name of a folder has the text.
export function matchesSearch({
  name,
  search,
}: {
  name: string;
  search: string;
}) {
  return name.toLowerCase().includes(search.toLowerCase());
}
