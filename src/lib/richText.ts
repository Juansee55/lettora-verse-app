const ALLOWED_TAGS = new Set([
  "A", "B", "BLOCKQUOTE", "BR", "DIV", "EM", "H1", "H2", "H3", "I", "LI", "OL", "P", "STRONG", "U", "UL",
]);

const hasMarkup = (value: string) => /<(?:a|b|blockquote|br|div|em|h[1-3]|i|li|ol|p|strong|u|ul)\b/i.test(value);

export const sanitizeRichText = (value: string): string => {
  if (typeof document === "undefined") return value;
  const template = document.createElement("template");
  template.innerHTML = value;

  const elements = Array.from(template.content.querySelectorAll("*"));
  for (const element of elements) {
    if (!ALLOWED_TAGS.has(element.tagName)) {
      element.replaceWith(...Array.from(element.childNodes));
      continue;
    }

    for (const attribute of Array.from(element.attributes)) {
      if (element.tagName === "A" && attribute.name === "href") continue;
      element.removeAttribute(attribute.name);
    }

    if (element.tagName === "A") {
      const anchor = element as HTMLAnchorElement;
      const href = anchor.getAttribute("href")?.trim() ?? "";
      if (href && !/^(https?:|mailto:|#)/i.test(href)) anchor.removeAttribute("href");
      anchor.setAttribute("rel", "noopener noreferrer");
      anchor.setAttribute("target", "_blank");
    }
  }

  return template.innerHTML;
};

export const toEditorHtml = (value: string): string => {
  if (!value) return "";
  if (hasMarkup(value)) return sanitizeRichText(value);

  return value
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${paragraph
      .split("\n")
      .map((line) => line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"))
      .join("<br>")}</p>`)
    .join("");
};

export const richTextToPlainText = (value: string): string => {
  if (typeof document === "undefined") return value.replace(/<[^>]*>/g, " ");
  const container = document.createElement("div");
  container.innerHTML = sanitizeRichText(value);
  return (container.textContent ?? "").replace(/\u00a0/g, " ").trim();
};

export const countRichTextWords = (value: string): number =>
  richTextToPlainText(value).split(/\s+/u).filter(Boolean).length;

export const countRichTextCharacters = (value: string): number =>
  richTextToPlainText(value).length;

export const splitRichTextParagraphs = (value: string): string[] => {
  if (!value.trim()) return [];
  if (!hasMarkup(value)) {
    return value
      .replace(/\r\n?/g, "\n")
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .map((paragraph) => paragraph
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\n/g, "<br>"));
  }

  if (typeof document === "undefined") return [sanitizeRichText(value)];
  const container = document.createElement("div");
  container.innerHTML = sanitizeRichText(value);
  const blocks = Array.from(container.childNodes)
    .map((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent?.trim() ?? "";
        return text ? `<p>${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>` : "";
      }
      return node instanceof HTMLElement ? node.outerHTML : "";
    })
    .filter(Boolean);
  return blocks.length ? blocks : [sanitizeRichText(value)];
};
