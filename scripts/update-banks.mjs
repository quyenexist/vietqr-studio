// Refreshes the bundled bank list and logos: pnpm update:banks
// The app itself never calls this; it only keeps the offline snapshot in the repo current.
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const LOGO_SIZE = 96;
const response = await fetch("https://api.vietqr.io/v2/banks");
if (!response.ok) throw new Error(`Bank API answered ${response.status}`);
const { data } = await response.json();
const supported = data.filter((bank) => bank.transferSupported === 1 && /^\w+$/.test(bank.code));

mkdirSync("public/banks", { recursive: true });

async function saveLogo({ code, logo, roundLogo }) {
  // Some banks have no round logo; some round logo links are broken.
  for (const url of [roundLogo, logo].filter(Boolean)) {
    const image = await fetch(url);
    if (!image.ok) continue;
    await sharp(Buffer.from(await image.arrayBuffer()))
      .resize(LOGO_SIZE, LOGO_SIZE, { fit: "contain", background: "#ffffff00" })
      .webp({ quality: 85 })
      .toFile(`public/banks/${code}.webp`);
    return url;
  }
  console.warn(`No logo for ${code}`);
  return "";
}

const banks = await Promise.all(
  supported.map(async (bank) => ({
    code: bank.code,
    bin: bank.bin,
    shortName: bank.shortName,
    name: bank.name,
    logo: await saveLogo(bank),
  })),
);
writeFileSync(
  "data/banks.json",
  `${JSON.stringify({ updatedAt: new Date().toISOString(), banks }, null, 2)}\n`,
);
console.log(`Saved ${banks.length} banks`);
