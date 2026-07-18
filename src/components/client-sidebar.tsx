import Link from "next/link";
import { logout } from "@/lib/auth/actions";

const NAV_ITEMS = [
  { href: "/cerca", label: "Cerca un avvocato" },
  { href: "/prenotazioni", label: "Le mie prenotazioni" },
];

export function ClientSidebar() {
  return (
    <aside className="w-full shrink-0 border-b border-border bg-card md:w-56 md:border-b-0 md:border-r">
      <nav className="flex gap-1 overflow-x-auto p-3 text-sm md:flex-col md:overflow-visible">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap rounded-lg px-3 py-2 text-foreground transition-colors hover:bg-muted"
          >
            {item.label}
          </Link>
        ))}
        <form action={logout} className="md:mt-2">
          <button
            type="submit"
            className="w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Esci
          </button>
        </form>
      </nav>
    </aside>
  );
}
