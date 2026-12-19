import { describe, expect, it } from "vitest";

// Fichiers lus en texte par Vite (?raw) : pas besoin des types Node dans ce projet Cloudflare.
import configPy from "../../../../processing/src/vertika_processing/config.py?raw";
import wranglerJsonc from "../../wrangler.jsonc?raw";
import { LIMIT_NAMES, checkSourceDuration, getLimits, isUploadSizeAllowed } from "./limits";

const DEFAULTS = {
  MAX_SOURCE_SECONDS: "3600",
  MIN_SOURCE_SECONDS: "120",
  MAX_UPLOAD_BYTES: "4294967296",
  MAX_CLIPS_PER_JOB: "5",
};

describe("getLimits", () => {
  it("convertit les variables en nombres", () => {
    expect(getLimits(DEFAULTS)).toEqual({
      maxSourceSeconds: 3600,
      minSourceSeconds: 120,
      maxUploadBytes: 4 * 1024 ** 3,
      maxClipsPerJob: 5,
    });
  });

  it.each(["", "abc", "0", "-1", "1.5", undefined])("refuse MAX_CLIPS_PER_JOB=%s", (value) => {
    expect(() => getLimits({ ...DEFAULTS, MAX_CLIPS_PER_JOB: value })).toThrow(/MAX_CLIPS_PER_JOB/);
  });

  it("refuse un minimum supérieur au maximum", () => {
    expect(() => getLimits({ ...DEFAULTS, MIN_SOURCE_SECONDS: "4000" })).toThrow();
  });
});

describe("checkSourceDuration (valeurs par défaut)", () => {
  const limits = getLimits(DEFAULTS);
  it.each([
    [61 * 60, "source_too_long"],
    [3600.5, "source_too_long"],
    [3600, null],
    [120, null],
    [119, "source_too_short"],
  ])("%s s → %s", (seconds, expected) => {
    expect(checkSourceDuration(seconds, limits)).toBe(expected);
  });
});

describe("isUploadSizeAllowed", () => {
  const limits = getLimits(DEFAULTS);
  it("accepte 4 Go tout juste, refuse au-delà", () => {
    expect(isUploadSizeAllowed(4 * 1024 ** 3, limits)).toBe(true);
    expect(isUploadSizeAllowed(4 * 1024 ** 3 + 1, limits)).toBe(false);
    expect(isUploadSizeAllowed(0, limits)).toBe(false);
  });
});

/** Retire les commentaires // et /* *\/ d'un JSONC, sans toucher aux chaînes ("http://…"). */
function stripJsonComments(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      const start = i;
      for (i++; i < text.length && text[i] !== '"'; i++) if (text[i] === "\\") i++;
      out += text.slice(start, i + 1);
    } else if (c === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      out += "\n";
    } else if (c === "/" && text[i + 1] === "*") {
      i = text.indexOf("*/", i + 2) + 1;
    } else {
      out += c;
    }
  }
  return out.replace(/,(\s*[}\]])/g, "$1");
}

describe("cohérence site / worker", () => {
  const wrangler = JSON.parse(stripJsonComments(wranglerJsonc));

  const pythonDefault = (name: string): string => {
    const match = configPy.match(new RegExp(`"${name}":\\s*([\\d_]+)`));
    if (!match) throw new Error(`${name} introuvable dans LIMIT_DEFAULTS (config.py)`);
    return match[1].replaceAll("_", "");
  };

  const envs: [string, Record<string, unknown>][] = [
    ["vars", wrangler.vars],
    ...Object.entries<{ vars: Record<string, unknown> }>(wrangler.env ?? {}).map(
      ([name, env]): [string, Record<string, unknown>] => [`env.${name}.vars`, env.vars],
    ),
  ];

  for (const [where, vars] of envs) {
    it.each(LIMIT_NAMES)(`${where}.%s = défaut de config.py`, (name) => {
      expect(String(vars[name])).toBe(pythonDefault(name));
    });
  }
});
