import { cn } from "cn";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "~/components/ui/field";

// A setting: its name and what it does, and beside them the control given as `children`.
export function SettingRow({
  title,
  description,
  labelFor,
  descriptionId,
  orientation = "horizontal",
  className,
  children,
}: React.PropsWithChildren<{
  title: string;
  description: string;
  // The id of the control, for one that a click anywhere on the setting is for.
  labelFor?: string;
  descriptionId?: string;
  // Responsive puts a wide control under the text where there is no room beside it.
  orientation?: "horizontal" | "responsive";
  className?: string;
}>) {
  return (
    <Field
      orientation={orientation}
      className={cn(
        "relative p-4",
        orientation === "responsive"
          ? "@md/field-group:has-[>[data-slot=field-content]]:items-center"
          : "has-[>[data-slot=field-content]]:items-center",
        className,
      )}
    >
      <FieldContent>
        {labelFor ? (
          // Stretched over the whole setting, so a click anywhere on it is a click on the control.
          <FieldLabel
            htmlFor={labelFor}
            className="cursor-pointer after:absolute after:inset-0"
          >
            {title}
          </FieldLabel>
        ) : (
          <FieldTitle>{title}</FieldTitle>
        )}
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      </FieldContent>
      {children}
    </Field>
  );
}
