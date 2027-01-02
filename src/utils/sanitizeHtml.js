// Blog/AI-generated HTML ko dangerouslySetInnerHTML me daalne se pehle
// saaf karo: script/iframe/form jaise tag, on* event handler, style aur
// javascript:/data: link hata diye jaate hain. Normal formatting
// (heading, paragraph, list, bold, link, image) bana rehta hai.
const ALLOWED_TAGS = new Set([
  "P", "BR", "H1", "H2", "H3", "H4", "H5", "H6",
  "STRONG", "B", "EM", "I", "U", "S", "SMALL", "SUB", "SUP",
  "UL", "OL", "LI", "BLOCKQUOTE", "CODE", "PRE", "HR",
  "A", "IMG", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD",
  "SPAN", "DIV",
]);
const ALLOWED_ATTRS = {
  A: ["href", "title"],
  IMG: ["src", "alt", "title"],
  TD: ["colspan", "rowspan"],
  TH: ["colspan", "rowspan"],
};

function safeUrl(value, isImage) {
  const url = String(value || "").trim();
  if (!url) return null;
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("/") || url.startsWith("#")) {
    return url;
  }
  if (!isImage && /^(mailto:|tel:)/i.test(url)) return url;
  return null;
}

export function sanitizeHtml(html) {
  const raw = String(html || "");
  if (!raw || typeof DOMParser === "undefined") return "";
  const doc = new DOMParser().parseFromString(raw, "text/html");
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      if (!ALLOWED_TAGS.has(child.tagName)) {
        // Tag hatao, andar ka text rakho (script/style ka text bhi hatao).
        if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM"].includes(child.tagName)) {
          child.remove();
        } else {
          walk(child); // andar ke node pehle saaf karo, fir tag unwrap karo
          child.replaceWith(...child.childNodes);
        }
        return;
      }
      const allowed = ALLOWED_ATTRS[child.tagName] || [];
      [...child.attributes].forEach((attr) => {
        const name = attr.name.toLowerCase();
        if (!allowed.includes(name)) {
          child.removeAttribute(attr.name);
          return;
        }
        if (name === "href" || name === "src") {
          const cleaned = safeUrl(attr.value, child.tagName === "IMG");
          if (!cleaned) child.removeAttribute(attr.name);
          else child.setAttribute(name, cleaned);
        }
      });
      if (child.tagName === "A") {
        child.setAttribute("rel", "noopener noreferrer");
      }
      walk(child);
    });
  };
  walk(doc.body);
  return doc.body.innerHTML;
}
