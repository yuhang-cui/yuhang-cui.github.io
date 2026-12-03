import rss from "@astrojs/rss";
import { getSortedPosts } from "@/utils/getSortedPosts";
import { getPostUrl } from "@/utils/getPostPaths";
import { getPostsByLocale, type Locale } from "@/utils/localePosts";
import { useTranslations } from "@/i18n";
import config from "@/config";

// 中文 RSS 在 /rss.xml，英文在 /en/rss.xml（src/pages/en/rss.xml.ts）
export async function buildRss(locale: Locale) {
  const t = useTranslations(locale);
  const sortedPosts = getSortedPosts(await getPostsByLocale(locale));

  return rss({
    title: t.site.title,
    description: t.site.description,
    // 英文 RSS 的频道链接指向英文首页；文章链接是以 / 开头的完整路径，不受影响
    site: locale === "en" ? new URL("en/", config.site.url).href : config.site.url,
    customData: `<language>${locale === "en" ? "en" : "zh-CN"}</language>`,
    items: sortedPosts.map(({ data, id, filePath }) => ({
      link: getPostUrl(id, filePath, locale),
      title: data.title,
      description: data.description,
      pubDate: new Date(data.modDatetime ?? data.pubDatetime),
    })),
  });
}

export function GET() {
  return buildRss("zh");
}
