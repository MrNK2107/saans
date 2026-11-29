"use client";
/** Skip-to-content link, the first tab stop on every page. */

import { useT } from "../useT";

/** Link that lets keyboard users jump past the header to #main. */
export function SkipLink() {
  const { t } = useT();
  return (
    <a href="#main" className="skip-link">
      {t("skip")}
    </a>
  );
}
