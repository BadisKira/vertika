import { describe, expect, it } from "vitest";

// Migration lue en texte (?raw), comme limits.test.ts lit config.py.
import initSql from "../../../../supabase/migrations/20261213140000_init.sql?raw";
import { CONSERVATION } from "./legal";

/** Durée par défaut de delete_after dans la table SQL donnée, en jours. */
function joursEnBase(table: string): number {
  const bloc = initSql.match(new RegExp(`create table public\\.${table} \\(([\\s\\S]*?)\\n\\);`));
  const duree = bloc?.[1].match(/delete_after[^\n]*interval '(\d+) days'/);
  if (!duree) throw new Error(`delete_after introuvable pour ${table}`);
  return Number(duree[1]);
}

describe("CONSERVATION", () => {
  it("annonce pour les sources la durée de la base", () => {
    expect(CONSERVATION.sourcesJours).toBe(joursEnBase("sources"));
  });

  it("annonce pour les clips la durée de la base", () => {
    expect(CONSERVATION.clipsJours).toBe(joursEnBase("clips"));
  });
});
