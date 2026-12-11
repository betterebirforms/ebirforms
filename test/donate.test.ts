import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DONATE_PAGE_URL, DONATE_URL, WALLET } from "../src/lib/donate.ts";

const README = ["README.md", "README.fil.md", "README.ceb.md"];

// One donate page, written in several places: keep them equal.
describe("donate link", () => {
  const handle = new URL(DONATE_URL).pathname.slice(1);
  it("is a Ko-fi page", () => {
    expect(DONATE_URL).toMatch(/^https:\/\/ko-fi\.com\/[A-Za-z0-9_]+$/);
  });
  it("matches GitHub's FUNDING.yml", () => {
    expect(readFileSync(".github/FUNDING.yml", "utf8")).toMatch(new RegExp(`^ko_fi: ${handle}$`, "m"));
  });
  it("is in every README", () => {
    for (const readme of README) expect(readFileSync(readme, "utf8")).toContain(`href="${DONATE_URL}"`);
  });
});

describe("GCash and Maya", () => {
  it("the desktop menu opens the README's support section", () => {
    expect(readFileSync("src-tauri/src/lib.rs", "utf8")).toContain(`const DONATE_PAGE_URL: &str = "${DONATE_PAGE_URL}";`);
    expect(DONATE_PAGE_URL).toMatch(/#support-this-project$/);
    expect(readFileSync("README.md", "utf8")).toMatch(/^## Support this project$/m);
  });
  it("every wallet card exists and is in every README", () => {
    for (const w of WALLET) {
      const file = `public-web/${w.card}`;
      expect(existsSync(file), file).toBe(true);
      expect(readFileSync(file, "utf8")).toMatch(/^<svg /);
      for (const readme of README) expect(readFileSync(readme, "utf8"), readme).toContain(`src="${file}"`);
    }
  });
  it("no card prints a phone number or a full name", () => {
    for (const w of WALLET) {
      const svg = readFileSync(`public-web/${w.card}`, "utf8");
      expect(svg).not.toMatch(/(\+?63|0)9\d{2}[- ]?\d{3}[- ]?\d{4}/);
      expect(svg).not.toMatch(/REVELO|NADALA/i);
    }
  });
});
