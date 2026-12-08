import { AccountNav } from "@/features/client-portal/account-nav";
import "./account.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <main
      id="main-content"
      className="public-container portal-account flex-1 py-6 sm:py-9"
    >
      <AccountNav />
      {children}
    </main>
  );
}
