async function renderSvgToPngBlob(svgUrl: string, size: number): Promise<Blob> {
  const res = await fetch(svgUrl);
  const svgText = await res.text();
  const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const objectUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to rasterize app icon SVG'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable');
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode PNG icon'));
      }, 'image/png');
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Downloads a crisp 1024x1024 PNG app/desktop icon with transparent corners */
export async function downloadPedalIconPng(): Promise<void> {
  const blob = await renderSvgToPngBlob('/icon.svg', 1024);
  triggerDownload(blob, 'LowTide-CE-3B-Icon.png');
}

/** Downloads a genuine Windows desktop .ico containing an embedded 256x256 PNG */
export async function downloadPedalIconIco(): Promise<void> {
  const pngBlob = await renderSvgToPngBlob('/icon.svg', 256);
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());

  // Standard 6-byte ICONDIR + 16-byte ICONDIRENTRY + PNG payload
  const headerSize = 6 + 16;
  const icoBuffer = new ArrayBuffer(headerSize + pngBytes.byteLength);
  const view = new DataView(icoBuffer);

  // ICONDIR
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // Type: 1 = ICO
  view.setUint16(4, 1, true); // Image count = 1

  // ICONDIRENTRY (256x256 is encoded as 0 in ICO spec)
  view.setUint8(6, 0); // Width (0 => 256)
  view.setUint8(7, 0); // Height (0 => 256)
  view.setUint8(8, 0); // Color palette count
  view.setUint8(9, 0); // Reserved
  view.setUint16(10, 1, true); // Color planes
  view.setUint16(12, 32, true); // Bits per pixel
  view.setUint32(14, pngBytes.byteLength, true); // Payload size
  view.setUint32(18, headerSize, true); // Payload offset

  new Uint8Array(icoBuffer, headerSize).set(pngBytes);
  const icoBlob = new Blob([icoBuffer], { type: 'image/x-icon' });
  triggerDownload(icoBlob, 'LowTide-CE-3B-Icon.ico');
}

/** Downloads the exact scalable vector SVG icon */
export async function downloadPedalIconSvg(): Promise<void> {
  const res = await fetch('/icon.svg');
  const blob = await res.blob();
  triggerDownload(blob, 'LowTide-CE-3B-Icon.svg');
}
