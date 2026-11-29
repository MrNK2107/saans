"use client";
/** Site footer with data credits. */

import { useT } from "../useT";

/** Footer with the health disclaimer and air-data credits. */
export function Footer() {
  const { t } = useT();
  return (
    <footer className="site-footer">
      <p>{t("disclaimer")}</p>
      <p>{t("footer.data")}</p>
    </footer>
  );
}
