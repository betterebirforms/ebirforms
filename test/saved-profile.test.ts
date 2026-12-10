// mod/improve/saved-profile: BIR's main screen gets a Saved profiles list. Served by the real Node host with the
// real shim, in Chromium: the list shows each profile/<TIN>.xml with its name, and picking one fills the TIN
// boxes and loads the profile through BIR's own loadBGXML, as typing the TIN does.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { chromium, type Browser } from "playwright";
import { createLegacyHost } from "../host/legacy-server";

const ORIGINAL = "vendor/original";
const has_original = existsSync(`${ORIGINAL}/BIRForms.hta`);
// CI installs no Playwright browser: skip there, as the other browser tests do
const HAS_CHROMIUM = await chromium.launch().then((b) => (void b.close(), true), () => false);

// a profile as BIR's main screen saves it (BIRForms.hta, the allXML lines)
const profile = (p: { fn: string; tin: [string, string, string, string]; rdo: string; email: string }) =>
  "<?xml version='1.0'?>\n" +
  [
    `fn=${escape(p.fn)}fn=`, `tin1=${p.tin[0]}tin1=`, `tin2=${p.tin[1]}tin2=`, `tin3=${p.tin[2]}tin3=`, `tin4=${p.tin[3]}tin4=`,
    `rdo=${p.rdo}rdo=`, `lob=${escape("RETAIL")}lob=`, `regAddr=${escape("1 RIZAL ST, MANILA")}regAddr=`, `zip=1000zip=`, `telNo=88880000telNo=`,
    `email=${p.email}email=`, `confirmtin1=${p.tin[0]}confirmtin1=`, `confirmtin2=${p.tin[1]}confirmtin2=`, `confirmtin3=${p.tin[2]}confirmtin3=`,
    `confirmtin4=${p.tin[3]}confirmtin4=`, `confirmemail=${p.email}confirmemail=`, `formType=formType=`,
  ].map((x) => `<div>${x}</div>\n`).join("");

describe.skipIf(!has_original || !HAS_CHROMIUM)("main screen: Saved profiles list", () => {
  let browser: Browser;
  let server: Server;
  let base = "";
  let data_dir = "";
  beforeAll(async () => {
    data_dir = mkdtempSync(join(tmpdir(), "ebf-profile-"));
    mkdirSync(join(data_dir, "profile"));
    writeFileSync(join(data_dir, "profile/12345678800000.xml"), profile({ fn: "ACME TRADING & SONS", tin: ["123", "456", "788", "00000"], rdo: "039", email: "acme@example.ph" }));
    // an old 3-digit branch file: picking it must not pad the branch to 00000 (no such file)
    writeFileSync(join(data_dir, "profile/456456450000.xml"), profile({ fn: "JUAN DELA CRUZ", tin: ["456", "456", "450", "000"], rdo: "040", email: "juan@example.ph" }));
    writeFileSync(join(data_dir, "profile/readme.txt"), "not a profile");
    const handle = createLegacyHost({ original_dir: ORIGINAL, data_dir, shim_url: "/legacy-shim.js", token: "t" });
    const shim = readFileSync("public/legacy-shim.js");
    server = createServer((req, res) => {
      if (req.url === "/legacy-shim.js") res.writeHead(200, { "content-type": "text/javascript" }).end(shim);
      else void handle(req, res);
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    browser = await chromium.launch();
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    server?.close();
    if (data_dir) rmSync(data_dir, { recursive: true, force: true });
  });

  it("lists each saved profile by TIN and name, and picking one loads it as typing the TIN does", async () => {
    const page = await browser.newPage();
    const said: string[] = [];
    page.on("dialog", (d) => (said.push(d.message()), void d.accept()));
    await page.goto(`${base}/legacy/BIRForms.hta`);
    await page.waitForSelector("#savedProfile");
    const option = await page.$$eval("#savedProfile option", (o) => o.map((x) => [(x as HTMLOptionElement).value, x.textContent]));
    expect(option).toEqual([
      ["", "Select a taxpayer..."],
      ["12345678800000.xml", "123-456-788-00000  ACME TRADING & SONS"],
      ["456456450000.xml", "456-456-450-000  JUAN DELA CRUZ"],
    ]);
    // the list sits just above the TIN row
    expect(await page.evaluate(() => document.getElementById("savedProfile")!.closest(".break")!.nextElementSibling!.contains(document.getElementById("tin1")))).toBe(true);

    const box = () => page.evaluate(() => ["tin1", "tin2", "tin3", "tin4", "fn", "rdo", "txtEmail"].map((id) => (document.getElementById(id) as HTMLInputElement).value));
    const before = [...said];
    await page.selectOption("#savedProfile", "12345678800000.xml");
    expect(await box()).toEqual(["123", "456", "788", "00000", "ACME TRADING & SONS", "039", "acme@example.ph"]);
    await page.selectOption("#savedProfile", "456456450000.xml");
    expect(await box()).toEqual(["456", "456", "450", "000", "JUAN DELA CRUZ", "040", "juan@example.ph"]);
    expect(said).toEqual(before); // no "invalid TIN" or other alert from picking
    await page.close();
  }, 60_000);

  it("re-reads the folder when opened, so a profile saved meanwhile is listed", async () => {
    const page = await browser.newPage();
    page.on("dialog", (d) => void d.accept());
    await page.goto(`${base}/legacy/BIRForms.hta`);
    await page.waitForSelector("#savedProfile");
    writeFileSync(join(data_dir, "profile/12345678800001.xml"), profile({ fn: "ACME BRANCH 1", tin: ["123", "456", "788", "00001"], rdo: "039", email: "b1@example.ph" }));
    await page.focus("#savedProfile");
    expect(await page.$$eval("#savedProfile option", (o) => o.map((x) => (x as HTMLOptionElement).value))).toContain("12345678800001.xml");
    await page.close();
  }, 60_000);
});
