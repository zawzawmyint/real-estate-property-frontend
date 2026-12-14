import { AccountNav } from "@/features/client-portal/account-nav";
import "./account.css";
import { documentsEnabled } from "@/features/documents/server";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main
      id="main-content"
      className="public-container portal-account flex-1 py-6 sm:py-9"
    >
      <AccountNav documents={await documentsEnabled()} />
      {children}
    </main>
  );
}
