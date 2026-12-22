import { useTranslation } from "react-i18next";
import Markdown from "markdown-to-jsx";

import { PageContent } from "~/components/route/page-content";
import { PageHeader } from "~/components/route/page-header";

import changelog from "../changelog.md?raw";

export function ChangelogPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader title={t("navChangelog")} />
      <PageContent>
        {/* Written in English only. */}
        <div lang="en" className="typeset">
          <Markdown options={{ enforceAtxHeadings: true }}>
            {changelog}
          </Markdown>
        </div>
      </PageContent>
    </>
  );
}
