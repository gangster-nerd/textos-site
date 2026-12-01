import type { Metadata } from "next";

import { NotFoundMain } from "@/components/site/NotFoundMain";
import { shellCopy } from "@/lib/i18n/shell";

export const metadata: Metadata = {
  title: shellCopy("en").notFound.title,
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <NotFoundMain locale="en" />;
}
