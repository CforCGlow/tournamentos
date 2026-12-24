import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const size = { width: 96, height: 96 };
export const contentType = "image/png";

export default async function Icon() {
  const logo = await readFile(join(process.cwd(), "public", "matchday-bd.png"));
  return new ImageResponse(
    <div style={{ display: "flex", width: 96, height: 96, overflow: "hidden", borderRadius: 48 }}>
      <img src={`data:image/png;base64,${logo.toString("base64")}`} alt=""
        width={549} height={183} style={{ position: "absolute", left: -2.5, top: -43.5 }} />
    </div>, size,
  );
}
