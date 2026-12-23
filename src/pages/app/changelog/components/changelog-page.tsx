import { useTranslation } from "react-i18next";
import Markdown from "markdown-to-jsx";

import { GithubIcon } from "~/components/brand/github-icon";
import { PageContent } from "~/components/route/page-content";
import { PageHeader } from "~/components/route/page-header";
import { buttonVariants } from "~/components/ui/button";

import changelog from "../changelog.md?raw";

export function ChangelogPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader title={t("navChangelog")}>
        <a
          href="https://github.com/Dodobrat/devnote"
          target="_blank"
          rel="noreferrer"
          aria-label={t("changelogGithub")}
          title={t("changelogGithub")}
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <GithubIcon className="size-5" />
        </a>
      </PageHeader>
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
