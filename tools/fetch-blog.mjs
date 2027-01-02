// 공간누리 블로그 RSS → cases.json (시공사례 페이지가 읽음)
// 실행: node tools/fetch-blog.mjs   (Node 18 이상, 추가 설치 없음)
import { readFile, writeFile } from "node:fs/promises";
const RSS = process.env.BLOG_RSS || "https://rss.blog.naver.com/zuibi.xml";
const xml = await (await fetch(RSS, { headers: { "User-Agent": "Mozilla/5.0 (site-builder)" } })).text();
const pick = (s, tag) => { const m = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i").exec(s); return m ? m[1].replace(/^<!\[CDATA\[|\]\]>$/g, "").trim() : ""; };
const text = h => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const img = h => { const m = /<img[^>]+src=["']([^"']+)/i.exec(h); return m ? m[1].replace(/^http:/, "https:") : ""; };
/* 큰 사진 후보 (안 열리면 화면에서 원래 썸네일로 바뀜) */
const big = u => u ? u.replace("://blogthumb.pstatic.net/", "://postfiles.pstatic.net/").replace(/\?type=[^&]*/, "?type=w773") : "";
const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map(([, it]) => {
  const desc = pick(it, "description"), d = new Date(pick(it, "pubDate"));
  return { title: text(pick(it, "title")), url: pick(it, "link").split("?")[0], date: isNaN(d) ? "" : d.toISOString().slice(0, 10), img: img(desc), big: big(img(desc)), excerpt: text(desc).slice(0, 180), author: "" };
}).filter(x => x.title && !/마이 블로그 리포트/.test(x.title)); // 네이버 자동 생성 글은 시공사례가 아니라 뺌
if (!items.length) { console.error("글을 찾지 못했어요. RSS 주소를 확인해 주세요."); process.exit(1); }
await writeFile(new URL("../cases.json", import.meta.url), JSON.stringify({ updated: new Date().toISOString(), items }, null, 1));
console.log(`cases.json: ${items.length}개`);
/* 사이트맵: 시공사례 수정일을 최신 글 날짜로 */
const sm = new URL("../sitemap.xml", import.meta.url), latest = items.map(x => x.date).sort().at(-1);
if (latest) await writeFile(sm, (await readFile(sm, "utf8")).replace(/(cases\.html<\/loc><lastmod>)[^<]*/, `$1${latest}`));
