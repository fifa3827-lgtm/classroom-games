# 저장소 맨 위에 sitemap.xml 을 만든다. 새 게임·소식을 넣은 뒤 다시 돌린다.
# 실행: python intro/tools/sitemap.py  (저장소 맨 위에서)
from pathlib import Path

SITE = "https://game.edoori.co.kr"
root = Path(__file__).resolve().parents[2]

urls = [SITE + "/", SITE + "/news/"]
for kind in ("intro", "news"):
    for page in sorted((root / kind).glob("*/index.html")):
        urls.append(f"{SITE}/{kind}/{page.parent.name}/")

body = "".join(f"  <url><loc>{u}</loc></url>\n" for u in urls)
xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
       '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + "</urlset>\n")
(root / "sitemap.xml").write_text(xml, encoding="utf-8", newline="\n")
print(len(urls), "pages")
