/**
 * The browser's copy of output.ts: same functions, done the way a browser can.
 * Printing opens the print window for just the receipt; files download.
 */
export type OutputResult = 'done' | 'print-dialog' | 'downloaded' | 'unavailable';

/** Prints the given page, not the app around it, through a hidden frame. */
export async function printHtml(html: string): Promise<OutputResult> {
  await new Promise<void>((resolve) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0;';
    frame.onload = () => {
      const win = frame.contentWindow;
      // Give images a moment to decode before the print window snapshots the page.
      setTimeout(() => {
        win?.focus();
        win?.print();
        setTimeout(() => frame.remove(), 1000);
        resolve();
      }, 250);
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
  return 'print-dialog';
}

/** A browser can't build a PDF itself: the print window's "Save as PDF" does it. */
export async function sharePdf(html: string): Promise<OutputResult> {
  await printHtml(html);
  return 'print-dialog';
}

export async function shareTextFile(fileName: string, content: string, mimeType: string): Promise<OutputResult> {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

export async function pickTextFile(): Promise<{ name: string; text: string } | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      resolve(file ? { name: file.name, text: await file.text() } : null);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function imageDataUri(uri: string | undefined): Promise<string | null> {
  return uri ?? null;
}
