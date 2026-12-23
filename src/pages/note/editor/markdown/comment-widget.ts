import { Decoration, WidgetType } from "@uiw/react-codemirror";

class CommentStartWidget extends WidgetType {
  toDOM() {
    const mark = document.createElement("span");
    mark.className = "cm-comment";
    mark.textContent = "// ";
    return mark;
  }
}

// In the place of the mark that starts a comment, for it not to be taken for text of the note.
export const COMMENT_START = Decoration.replace({
  widget: new CommentStartWidget(),
});
