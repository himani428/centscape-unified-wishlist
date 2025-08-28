import { PREVIEW_API_BASE } from '../config';

export type PreviewResponse = {
  title: string | null;
  image: string | null;
  price: string | null;
  currency: string | null;
  siteName: string | null;
  sourceUrl: string;
};

export async function getPreview(url: string, rawHtml?: string): Promise<PreviewResponse> {
  const res = await fetch(`${PREVIEW_API_BASE}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(rawHtml ? { url, raw_html: rawHtml } : { url }),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`Preview failed: ${res.status} ${t}`);
  }
  return res.json();
}
