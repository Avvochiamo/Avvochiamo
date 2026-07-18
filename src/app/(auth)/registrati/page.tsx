"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signup, type SignupState } from "./actions";

const initialState: SignupState = {};

export default function RegistratiPage() {
  const [state, action, pending] = useActionState(signup, initialState);

  return (
    <main className="mx-auto flex max-w-sm flex-1 flex-col justify-center gap-4 px-6 py-24">
      <h1 className="text-2xl font-semibold">Registrati</h1>

      <form action={action} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2 text-sm">
          <legend className="mb-1">Ti registri come</legend>
          <div className="flex gap-6">
            <label className="flex items-center gap-2">
              <input type="radio" name="role" value="CLIENT" defaultChecked required />
              Cliente
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="role" value="LAWYER" required />
              Avvocato
            </label>
          </div>
        </fieldset>

        <label className="flex flex-col gap-1 text-sm">
          Tipo di cliente (se ti registri come cliente)
          <select
            name="clientType"
            defaultValue="INDIVIDUAL"
            className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
          >
            <option value="INDIVIDUAL">Privato</option>
            <option value="MICRO_BUSINESS">Micro-impresa</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Email
          <input
            name="email"
            type="email"
            required
            className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Password
          <input
            name="password"
            type="password"
            minLength={8}
            required
            className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
          />
        </label>

        {state?.error && <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-full bg-foreground px-6 text-background transition-colors hover:bg-[#383838] disabled:opacity-50 dark:hover:bg-[#ccc]"
        >
          {pending ? "Creazione account…" : "Crea account"}
        </button>
      </form>

      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Hai già un account?{" "}
        <Link href="/login" className="underline">
          Accedi
        </Link>
      </p>
    </main>
  );
}
