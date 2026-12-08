import { PublicSectionHeader } from "@/components/layout/public-section-header";
import type { ReactNode } from "react";

export function AccountFrame({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <main
      id="main-content"
      className="public-container flex flex-1 justify-center py-8 sm:py-14"
    >
      <section className="h-fit w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
        <PublicSectionHeader
          level={1}
          title={title}
          description={description}
          className="mb-5"
        />
        {children}
      </section>
    </main>
  );
}
