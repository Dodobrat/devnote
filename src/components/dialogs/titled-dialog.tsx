import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";

// A dialog with a title and what it is for. `children` start fresh each time it opens.
export function TitledDialog({
  title,
  description,
  open,
  onClose,
  className,
  children,
}: React.PropsWithChildren<{
  title: string;
  description: string;
  open: boolean;
  onClose: () => void;
  className?: string;
}>) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className={className}>
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
