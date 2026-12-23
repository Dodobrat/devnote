import { useTranslation } from "react-i18next";

import { ButtonLink } from "~/components/buttons/button-link";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "~/components/ui/empty";

export function RouteNotFound() {
  const { t } = useTranslation();

  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          <h2>{t("notFoundHeading")}</h2>
        </EmptyTitle>
        <EmptyDescription>{t("notFoundDescription")}</EmptyDescription>
      </EmptyHeader>
      <ButtonLink to="/note/new">{t("navNewNote")}</ButtonLink>
    </Empty>
  );
}
