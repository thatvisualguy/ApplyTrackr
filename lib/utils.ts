import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export async function getFaviconUrl(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  
  let cleanUrl = url.trim();
  if (!/^https?:\/\//i.test(cleanUrl)) {
    cleanUrl = 'https://' + cleanUrl;
  }
  
  try {
    const parsed = new URL(cleanUrl);
    const origin = parsed.origin;
    const domain = parsed.hostname.replace(/^www\./i, '');

    // 1. Try fetching the HTML and parsing link tags
    try {
      const response = await fetch(cleanUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        signal: AbortSignal.timeout(5000) // 5s timeout
      });
      
      if (response.ok) {
        const html = await response.text();
        const linkRegex = /<link\s+[^>]*rel=["'](icon|shortcut icon|apple-touch-icon|apple-touch-icon-precomposed)["'][^>]*>/gi;
        const hrefRegex = /href=["']([^"']+)["']/i;
        
        let faviconHref: string | null = null;
        let match;
        
        while ((match = linkRegex.exec(html)) !== null) {
          const tag = match[0];
          const hrefMatch = hrefRegex.exec(tag);
          if (hrefMatch) {
            faviconHref = hrefMatch[1];
            // Prefer larger icons like apple-touch-icon or sizes="192x192" or "32x32"
            if (tag.toLowerCase().includes('apple-touch-icon') || tag.includes('192x192') || tag.includes('32x32')) {
              break;
            }
          }
        }
        
        if (faviconHref) {
          // Resolve relative URL
          if (faviconHref.startsWith('//')) {
            return 'https:' + faviconHref;
          } else if (faviconHref.startsWith('/')) {
            return origin + faviconHref;
          } else if (!/^https?:\/\//i.test(faviconHref)) {
            const base = cleanUrl.endsWith('/') ? cleanUrl : cleanUrl + '/';
            return new URL(faviconHref, base).toString();
          }
          return faviconHref;
        }
      }
    } catch (e) {
      console.warn("Failed to fetch site HTML for favicon:", e);
    }

    // 2. If parsing HTML fails, check origin/favicon.ico
    try {
      const testIcoUrl = origin + '/favicon.ico';
      const response = await fetch(testIcoUrl, { method: 'HEAD', signal: AbortSignal.timeout(2000) });
      if (response.ok) {
        return testIcoUrl;
      }
    } catch (e) {
      // ignore
    }

    // 3. Fallback to Google Favicon API
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  } catch {
    return null;
  }
}
