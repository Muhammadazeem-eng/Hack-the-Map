import QRCode from "qrcode";

/**
 * A QR code as one vector path, so it prints sharp at any size. It is built on
 * our server from the address alone; nothing is sent to any service.
 */
export type QrShape = {
  /** Modules per side, without the quiet zone. */
  size: number;
  /** SVG path of the dark modules, in module units. */
  path: string;
};

export function qrShape(text: string): QrShape {
  // Level M survives a creased or slightly dirty print without making the code dense.
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  const { size, data } = modules;
  let path = "";
  for (let y = 0; y < size; y += 1) {
    let x = 0;
    while (x < size) {
      if (!data[y * size + x]) {
        x += 1;
        continue;
      }
      // Join neighbours in a row into one rectangle: fewer shapes, no hairlines between them.
      let end = x;
      while (end < size && data[y * size + end]) end += 1;
      path += `M${x} ${y}h${end - x}v1h-${end - x}z`;
      x = end;
    }
  }
  return { size, path };
}
