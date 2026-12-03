// 站内搜索的索引：构建时把每篇文章整理成纯文本，浏览器里按原文字面匹配（中文不需要分词）。
// 中文在 /search-index.json，英文在 /en/search-index.json。
import { getPostUrl } from "./getPostPaths";
import { getSortedPosts } from "./getSortedPosts";
import { getPostsByLocale, type Locale } from "./localePosts";
import { categoryColorClass } from "./categories";
import { slugifyStr } from "./slugify";
import dayjs from "dayjs";

export type SearchDoc = {
  title: string;
  url: string;
  date: string;
  category: string;
  categoryClass: string;
  description: string;
  headings: string;
  text: string;
};

// 去掉标签。MDX 组件的属性里可能有 {…}、箭头函数 =>、字符串里的 >，
// 所以要数着括号和引号，找到标签真正结束的那个 >。正文里的 "a < b" 不是标签，原样留下。
function stripTags(s: string): string {
  let out = "";
  let i = 0;
  while (i < s.length) {
    if (s[i] === "<" && /[A-Za-z/!]/.test(s[i + 1] ?? "")) {
      let depth = 0;
      let quote = "";
      let j = i + 1;
      for (; j < s.length; j++) {
        const c = s[j];
        if (quote) {
          if (c === quote) quote = "";
        } else if (c === '"' || c === "'" || c === "`") {
          if (depth > 0 || s[j - 1] === "=") quote = c;
        } else if (c === "{") depth++;
        else if (c === "}") depth--;
        else if (c === ">" && depth <= 0) break;
      }
      out += " ";
      i = j + 1;
    } else out += s[i++];
  }
  return out;
}

// Markdown / MDX 正文 → 纯文本：去掉代码块、import / export 语句、HTML 和组件标签、链接网址和格式符号
function toPlainText(body: string): string {
  return stripTags(
    body
      .replace(/```[\s\S]*?```/g, " ")
      // import / export 语句可能跨多行，到下一个空行为止
      .replace(/^(?:import|export) [\s\S]*?(?=\n[ \t]*\n|$(?![\s\S]))/gm, " ")
      .replace(/<svg[\s\S]*?<\/svg>/g, " ")
  )
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>#|]/g, " ")
    .replace(/^\s*[-:]+\s*$/gm, " ")
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function buildSearchIndex(locale: Locale): Promise<SearchDoc[]> {
  const posts = getSortedPosts(await getPostsByLocale(locale));
  return posts.map(post => {
    const body = post.body ?? "";
    const headings = [...body.matchAll(/^#{2,4}\s+(.+)$/gm)].map(m => m[1].trim()).join(" · ");
    const category = post.data.tags[0] ?? "";
    return {
      title: post.data.title,
      url: getPostUrl(post.id, post.filePath, locale),
      date: dayjs(post.data.pubDatetime).format("YYYY-MM-DD"),
      category,
      categoryClass: category ? categoryColorClass(slugifyStr(category)) : "",
      description: post.data.description,
      headings,
      text: toPlainText(body),
    };
  });
}
