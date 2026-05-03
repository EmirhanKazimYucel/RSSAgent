import * as cheerio from 'cheerio';

/** RSS/HTML içinden düz metin (LLM girdisi). */
export function stripHtml(html) {
  if (!html) return '';
  return String(html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * RSS özeti kısaysa makale URL’sinden gövde çekerek metni zenginleştirir.
 */
export async function buildCorpusForLlm(article, options = {}) {
  const minFetch = options.minSnippetForFetch ?? 400;
  const maxTotal = options.maxTotal ?? 8500;
  const title = article.title || '';
  const snippet = stripHtml(
    article.contentEncoded || article.content || article.contentSnippet || ''
  ).slice(0, 2800);
  let body = snippet || stripHtml(title);
  if (article.link && body.length < minFetch && process.env.ARTICLE_FETCH !== '0') {
    const extra = await fetchArticlePlainText(article.link, { maxLen: 6500 });
    if (extra) body = `${body}\n\n---\n${extra}`;
  }
  const header = title ? `BAŞLIK: ${title}\n\n` : '';
  return `${header}${body}`.slice(0, maxTotal);
}

/**
 * Haber linkinden düz metin çıkarır (RSS özeti yetersiz kaldığında).
 * Başarısız olursa null.
 */
export async function fetchArticlePlainText(url, opts = {}) {
  const timeoutMs = opts.timeoutMs ?? 12000;
  const maxLen = opts.maxLen ?? 6000;
  if (!url || typeof url !== 'string') return null;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': process.env.RSSAGENT_FETCH_UA || 'RSSAgent/1.1 (+https://localhost; article enrichment)',
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,tr;q=0.8',
      },
    });
    if (!res.ok) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('text/html') && !ct.includes('application/xhtml')) {
      return null;
    }
    const html = await res.text();
    const $ = cheerio.load(html);
    $('script, style, noscript, svg, iframe, nav, footer, header, aside, form').remove();
    let chunk =
      $('article, main, [role="main"], .post-content, .entry-content, .article-body, .article__body, #article-body, #content article')
        .first()
        .text() || '';
    if (!chunk.trim()) {
      chunk = $('body').text() || '';
    }
    const text = chunk.replace(/\s+/g, ' ').trim();
    if (text.length < 80) return null;
    return text.slice(0, maxLen);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
