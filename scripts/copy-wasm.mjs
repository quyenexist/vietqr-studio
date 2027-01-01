// Serve the QR reader from our own origin instead of the library's default CDN.
import { copyFileSync } from "node:fs";

copyFileSync("node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", "public/zxing_reader.wasm");
