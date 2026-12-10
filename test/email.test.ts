// BIR fills one box per form with the profile's email (globalEmail) on every open. The web fills the same box
// (src/form/email.ts); this checks that list against BIR's forms, and that each box is on the web's page.
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { BIR_EMAIL } from "../src/form/email.ts";
import { NATIVE_FORM } from "../src/form/registry.ts";

const FORM_DIR = "vendor/original/forms";

describe("the email box BIR fills from the profile", () => {
  it("every entry is a native form whose page has that box", () => {
    for (const [code, id] of Object.entries(BIR_EMAIL)) {
      expect(NATIVE_FORM[code], code).toBeDefined();
      const layout = `asset/bir/layout/${code}.html`;
      if (existsSync(layout)) expect(readFileSync(layout, "utf8"), `${code}: ${id}`).toContain(`id="${id}"`);
    }
  });

  it.skipIf(!existsSync(FORM_DIR))("matches BIR's forms: the box each one sets to globalEmail", () => {
    const bir: Record<string, string> = {};
    for (const file of readdirSync(FORM_DIR).filter((f) => f.endsWith(".hta"))) {
      const ids = new Set(Array.from(readFileSync(`${FORM_DIR}/${file}`, "utf8").matchAll(/getElementById\(['"]([^'"]*Email[^'"]*)['"]\)\.value\s*=\s*globalEmail/g), (m) => m[1]!));
      expect(ids.size, file).toBeLessThanOrEqual(1);
      const [id] = ids;
      if (id) bir[file.replace(/^BIR-Form/, "").replace(/\.hta$/, "")] = id;
    }
    expect(BIR_EMAIL).toEqual(bir);
  });
});
