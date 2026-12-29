import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { EditorView, Extension } from "@uiw/react-codemirror";

import { imagesApi } from "~/api/notes/images";
import { toast } from "~/components/ui/toast";
import { normalizeError } from "~/lib/errors";
import { createImageMarkdown } from "~/lib/notes/note-images";
import { imageQueryOptions } from "~/queries/notes/images";

import { readImageSize } from "./image-widget";
import { noteImagesFacet } from "./note-images";

type AddedImages = { view: EditorView; files: readonly File[] };

// Gives the editor the stored images, and stores those added to the text.
export function useNoteImages(): Extension {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationFn: ({ files }: AddedImages) => imagesApi.create(files),
    onSuccess: async (ids, { view, files }) => {
      await Promise.all(
        ids.map(async (id, index) => {
          const file = files[index];
          if (file) await readImageSize({ id, file });
        }),
      );
      // The user has left the note: an image that no note shows is deleted later.
      if (!view.dom.isConnected) return;
      const text = ids
        .map((id, index) =>
          createImageMarkdown({ id, fileName: files[index]?.name ?? "" }),
        )
        .join("\n");
      view.dispatch(view.state.replaceSelection(text), {
        scrollIntoView: true,
        userEvent: "input",
      });
    },
    // A toast: the text has no place for it.
    onError: (error) =>
      toast.add({
        type: "error",
        title: t("editorImageFailed"),
        description: normalizeError(error, t),
      }),
  });

  return noteImagesFacet.of({
    loadImage: async (id) =>
      (await queryClient.query(imageQueryOptions(id)))?.blob ?? null,
    addImages: mutate,
  });
}
