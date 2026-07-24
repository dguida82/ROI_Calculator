import fs from "node:fs";
import path from "node:path";

export const LOGO_BUFFER: Buffer = fs.readFileSync(
  path.join(process.cwd(), "public", "logo-cva.jpeg")
);
