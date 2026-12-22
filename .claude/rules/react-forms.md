---
paths:
  - "src/components/form/**"
  - "src/components/notes/**"
  - "src/pages/**"
  - "src/schemas/**"
---

# React: forms

`components/form/` wraps TanStack Form. No raw `<form>`, no raw `<input>` in a form, no `useState` per field. Example:
`components/notes/edit-note-title-dialog.tsx`.

- `useAppForm({ ...createDefaultFormValidation(schema), defaultValues, onSubmit })` validates on submit, then on change. Zod
  validates, not the browser: `form.Form` is `noValidate`, stops the submit event (React bubbles it through portals) and handles
  the rejected submit.
- `onSubmit` awaits `mutateAsync`, so the form knows it is submitting. The mutation's error shows in a `MutationError` above the
  submit button.
- A submit started elsewhere (a shortcut) calls `form.handleSubmit().catch(ignoreShownSubmitError)`.
- Every control has a visible label, and the right `type` and `autoComplete`. Never block paste.
- `form.SubmitButton` is disabled while submitting and while nothing changed. Do not disable it for invalid values: the
  validation messages explain them.
- A new field type is a component in `components/form/fields/` that reads `useFieldContext<T>()`, shaped like `TextField` (label,
  `data-invalid`, `aria-invalid`, `TranslatedFieldError`), registered in `fieldComponents` in `form/utils.ts`.
- In a dialog, the fields go in `DialogBody` and the submit button in `DialogFooter`. The form is a component of its own inside
  `DialogContent`, so it starts fresh each time the dialog opens.
