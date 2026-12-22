const ALLOWED_TAGS: Record<string, readonly string[]> = {
  a: ["href", "title"],
  b: [],
  blockquote: [],
  br: [],
  code: [],
  div: [],
  em: [],
  h1: [],
  h2: [],
  h3: [],
  h4: [],
  i: [],
  img: ["src", "alt", "title", "width", "height"],
  li: [],
  ol: [],
  p: [],
  pre: [],
  span: [],
  strong: [],
  table: [],
  tbody: [],
  td: [],
  th: [],
  thead: [],
  tr: [],
  u: [],
  ul: [],
};

const VOID_TAGS = new Set(["br", "img"]);

export function cardMarkup(source: string) {
  const text = source.replace(/\r\n/g, "\n").trim();
  if (!text) return "";
  return sanitizeHtml(markdownToHtml(text));
}

export function placeImageInMarkdown(
  text: string,
  side: "front" | "back",
  mediaId: string | null,
) {
  return embedImagesInMarkdown(text, side, mediaId ? [`/media/${mediaId}`] : []);
}

export function embedImagesInMarkdown(
  text: string,
  side: "front" | "back",
  urls: string[],
) {
  let next = text;
  urls.forEach((url, index) => {
    const token = `pending:${side}:${index}`;
    const legacy = `pending:${side}`;
    if (next.includes(token)) {
      next = next.split(token).join(url);
      return;
    }
    if (index === 0 && next.includes(legacy) && !next.includes(`${legacy}:`)) {
      next = next.split(legacy).join(url);
      return;
    }
    const image = `![${side === "front" ? "Front image" : "Back image"}](${url})`;
    const trimmed = next.trim();
    next = trimmed ? `${trimmed}\n\n${image}` : image;
  });
  return next;
}

function markdownToHtml(text: string) {
  if (!/<\/?[a-zA-Z]/.test(text)) return markdownBlocks(text);
  return text
    .split(/(<\/?[a-zA-Z][a-zA-Z0-9]*\b[^>]*>)/g)
    .map((part) =>
      /^<\/?[a-zA-Z][a-zA-Z0-9]*\b[^>]*>$/.test(part)
        ? part
        : inlineMarkdown(part).replace(/\n/g, "<br>"),
    )
    .join("");
}

function markdownBlocks(text: string) {
  if (!text) return "";
  const blocks = text.split(/\n{2,}/).filter((block) => block.trim());
  return blocks.map(renderBlock).join("");
}

function renderBlock(block: string) {
  const lines = block.split("\n");
  if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
    return `<ul>${lines
      .map((line) => `<li>${inlineMarkdown(line.replace(/^\s*[-*]\s+/, ""))}</li>`)
      .join("")}</ul>`;
  }
  if (lines.every((line) => /^\s*\d+\.\s+/.test(line))) {
    return `<ol>${lines
      .map((line) => `<li>${inlineMarkdown(line.replace(/^\s*\d+\.\s+/, ""))}</li>`)
      .join("")}</ol>`;
  }
  const heading = /^(#{1,4})\s+(.+)$/.exec(block.trim());
  if (heading && !block.includes("\n")) {
    const level = heading[1].length;
    return `<h${level}>${inlineMarkdown(heading[2])}</h${level}>`;
  }
  return `<p>${lines.map((line) => inlineMarkdown(line)).join("<br>")}</p>`;
}

function inlineMarkdown(text: string) {
  let html = escapeHtml(text);
  html = html.replace(
    /!\[([^\]]*)\]\(([^)\s]+)\)/g,
    (_match, alt: string, src: string) => imageTag(src, alt),
  );
  html = html.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_match, label: string, href: string) => linkTag(href, label),
  );
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return html;
}

function imageTag(src: string, alt: string) {
  const safe = safeUrl(decodeHtml(src));
  if (!safe) return alt;
  return `<img src="${escapeHtml(safe)}" alt="${alt}">`;
}

function linkTag(href: string, label: string) {
  const safe = safeUrl(decodeHtml(href));
  if (!safe) return label;
  return `<a href="${escapeHtml(safe)}">${label}</a>`;
}

function sanitizeHtml(html: string) {
  const withoutDangerous = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|link|meta)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|link|meta)\b[^>]*\/?>/gi, "");
  return withoutDangerous.replace(
    /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)\/?>/g,
    (match, rawName: string, rawAttrs: string) => {
      const name = rawName.toLowerCase();
      const allowed = ALLOWED_TAGS[name];
      if (!allowed) return "";
      if (match.startsWith("</")) return VOID_TAGS.has(name) ? "" : `</${name}>`;
      const attrs = sanitizeAttributes(rawAttrs, allowed);
      return VOID_TAGS.has(name) ? `<${name}${attrs}>` : `<${name}${attrs}>`;
    },
  );
}

function sanitizeAttributes(rawAttrs: string, allowed: readonly string[]) {
  const kept: string[] = [];
  const pattern = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  for (const match of rawAttrs.matchAll(pattern)) {
    const name = match[1].toLowerCase();
    if (!allowed.includes(name) || name.startsWith("on")) continue;
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (name === "href" || name === "src") {
      const safe = safeUrl(value);
      if (!safe) continue;
      kept.push(`${name}="${escapeHtml(safe)}"`);
      continue;
    }
    if ((name === "width" || name === "height") && !/^\d{1,4}$/.test(value)) {
      continue;
    }
    kept.push(`${name}="${escapeHtml(value)}"`);
  }
  return kept.length === 0 ? "" : ` ${kept.join(" ")}`;
}

function safeUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("..")) return null;
  if (trimmed.startsWith("/media/")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function decodeHtml(value: string) {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}
