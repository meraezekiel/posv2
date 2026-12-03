import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/**
 * Printing and files on the phone. The web build has its own copy in
 * output.web.ts with the same functions, so screens never branch on platform.
 *
 * Printing goes through the phone's print service: a Bluetooth thermal
 * printer shows up there once it is paired in Bluetooth settings and its
 * print-service app (RawBT, or the printer brand's own) is installed.
 */

/** What happened, so the screen can say the right thing. */
export type OutputResult = 'done' | 'print-dialog' | 'downloaded' | 'unavailable';

export async function printHtml(html: string, widthPt?: number): Promise<OutputResult> {
  await Print.printAsync({ html, ...(widthPt ? { width: widthPt } : {}) });
  return 'done';
}

/** Renders the page to a PDF and opens the share sheet (Messenger, Viber, Gmail…). */
export async function sharePdf(html: string, fileName: string, widthPt?: number): Promise<OutputResult> {
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  const { uri } = await Print.printToFileAsync({ html, ...(widthPt ? { width: widthPt } : {}) });
  const target = new File(Paths.cache, fileName);
  if (target.exists) target.delete();
  await new File(uri).move(target);
  await Sharing.shareAsync(target.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: fileName });
  return 'done';
}

/** Writes a text file (a backup or a CSV) and opens the share sheet to save or send it. */
export async function shareTextFile(fileName: string, content: string, mimeType: string): Promise<OutputResult> {
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: fileName });
  return 'done';
}

/** Opens the file picker; null when the person backs out. */
export async function pickTextFile(): Promise<{ name: string; text: string } | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  return { name: picked.result.name, text: await picked.result.text() };
}

const IMAGE_TYPES: Record<string, string> = { png: 'image/png', webp: 'image/webp', gif: 'image/gif' };

/** A stored image inlined into printable HTML; null if it can't be read. */
export async function imageDataUri(uri: string | undefined): Promise<string | null> {
  if (!uri) return null;
  if (uri.startsWith('data:')) return uri;
  try {
    const extension = uri.split('.').pop()?.split('?')[0]?.toLowerCase() ?? '';
    const data = await new File(uri).base64();
    return `data:${IMAGE_TYPES[extension] ?? 'image/jpeg'};base64,${data}`;
  } catch {
    return null;
  }
}
