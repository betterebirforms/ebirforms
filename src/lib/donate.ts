/**
 * Where a user can support the project: one Ko-fi page (it takes PayPal and cards). The same URL is in
 * `.github/FUNDING.yml` and the README; `test/donate.test.ts` keeps them equal.
 */
export const DONATE_URL = "https://ko-fi.com/betterebirforms";

/**
 * GCash and Maya, shown above Ko-fi: one card each (QR + the wallet's logo), from the owner's own "My QR"
 * (QR Ph / InstaPay, so any Philippine bank app can scan them too). No phone number is printed anywhere: the
 * Maya code was rebuilt with the name masked and its "+63" display line removed (Maya routes by the number,
 * so the number itself stays inside the code). Files live in `public-web/support/`; the README shows the same files.
 */
export const WALLET = [
  { wallet_code: "gcash", label: "GCash", card: "support/gcash.svg" },
  { wallet_code: "maya", label: "Maya", card: "support/maya.svg" },
] as const;

/**
 * The desktop's Support > Donate opens the README's support section (GCash, Maya and Ko-fi in one place).
 * Same URL as `DONATE_PAGE_URL` in `src-tauri/src/lib.rs`; `test/donate.test.ts` checks.
 */
export const DONATE_PAGE_URL = "https://github.com/betterebirforms/ebirforms#support-this-project";
