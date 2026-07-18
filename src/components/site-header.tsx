import Link from "next/link";
import { getSession } from "@/lib/auth/dal";
import { logout } from "@/lib/auth/actions";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4 text-sm">
        <Link href="/" className="font-serif text-lg font-semibold tracking-tight text-primary">
          Avvochiamo
        </Link>
        <nav className="flex items-center gap-6 text-muted-foreground">
          {!session && (
            <>
              <Link href="/login" className="transition-colors hover:text-foreground">
                Accedi
              </Link>
              <Link
                href="/registrati"
                className="rounded-full bg-primary px-4 py-2 text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                Registrati
              </Link>
            </>
          )}
          {session?.role === "LAWYER" && (
            <>
              <Link href="/lawyer/dashboard" className="transition-colors hover:text-foreground">
                Dashboard
              </Link>
              <Link
                href="/lawyer/prenotazioni"
                className="transition-colors hover:text-foreground"
              >
                Agenda
              </Link>
            </>
          )}
          {session?.role === "ADMIN" && (
            <Link href="/admin/verifiche" className="transition-colors hover:text-foreground">
              Verifiche
            </Link>
          )}
          {session && session.role !== "CLIENT" && (
            <form action={logout}>
              <button type="submit" className="transition-colors hover:text-foreground">
                Esci
              </button>
            </form>
          )}
        </nav>
      </div>
    </header>
  );
}
