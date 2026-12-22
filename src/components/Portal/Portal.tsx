import { createPortal } from "react-dom";

type PortalProps = {
  children: React.ReactNode;
  id?: string;
};

export function Portal({ children, id }: PortalProps) {
  const el = id ? document.getElementById(id) : null;

  return createPortal(children, el ?? document.body);
}
