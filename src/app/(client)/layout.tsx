import { getSession } from "@/lib/auth/dal";
import { ClientSidebar } from "@/components/client-sidebar";

export default async function ClientAreaLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (session?.role !== "CLIENT") {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col md:flex-row">
      <ClientSidebar />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
