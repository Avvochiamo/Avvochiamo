"use client";

import { useState } from "react";

export function LawFirmField({
  defaultPartOfLawFirm,
  defaultLawFirmName,
}: {
  defaultPartOfLawFirm: boolean;
  defaultLawFirmName: string;
}) {
  const [partOfLawFirm, setPartOfLawFirm] = useState(defaultPartOfLawFirm);

  return (
    <div className="flex flex-col gap-2 text-sm">
      <span>Fai parte di uno studio legale?</span>
      <div className="flex gap-4">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="partOfLawFirm"
            value="si"
            checked={partOfLawFirm}
            onChange={() => setPartOfLawFirm(true)}
          />
          Sì
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="partOfLawFirm"
            value="no"
            checked={!partOfLawFirm}
            onChange={() => setPartOfLawFirm(false)}
          />
          No
        </label>
      </div>
      {partOfLawFirm && (
        <input
          name="lawFirmName"
          required
          defaultValue={defaultLawFirmName}
          placeholder="Nome dello studio legale"
          className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
        />
      )}
    </div>
  );
}
