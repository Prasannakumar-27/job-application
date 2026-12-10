"use client";

import dynamic from "next/dynamic";

const ApplicationWizard = dynamic(
  () => import("@/components/ApplicationWizard"),
  {
    ssr: false,
    loading: () => <main className="loading-page" aria-label="Loading application" />,
  }
);

export default function ClientApplication() {
  return <ApplicationWizard />;
}
