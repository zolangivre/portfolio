#!/bin/bash
# Checks every page in the sitemap, every image, video and PDF those pages
# show or link to, and every external link stored in the published content
# (project GitHub and live URLs, CTAs, social links, technologies).
# Read-only: GET requests through the public site and API.
#
#   check-links.sh [site-url] [out-file]
#   defaults: https://www.zolangivre.com  plans/.health/links.tsv (gitignored)
#
# Output, one line per URL: kind  status  seconds  url  source
# kind is page, media or external; source is the first page using a media file.
# status 000 means no answer (DNS, timeout, TLS). Some sites answer bots
# with an error whatever the link (LinkedIn: 999); the skill sorts those out.
set -euo pipefail

site=${1:-https://www.zolangivre.com}
out=${2:-plans/.health/links.tsv}
[[ $site =~ ^https://[A-Za-z0-9.-]+(:[0-9]+)?$ ]] || { echo "invalid site URL: $site" >&2; exit 1; }
mkdir -p "$(dirname "$out")"
host=${site#https://}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# URLs come from the sitemap and from content. Only well-formed http(s) URLs
# whose host is a domain name ending in a letters-only TLD go further: that
# rules out every spelling of an IP address (127.0.0.1, 127.1, 2130706433,
# 0x7f.0.1, [::1]), `localhost`, and user@host forms, and .local, .internal
# and .localhost names are dropped too, so a link in the content can't make
# this script probe the machine or network it runs on. curl gets each URL
# through --url (never read as an option), http(s) only, and doesn't follow
# redirects: a redirect could lead to a host no one checked, so a 3xx counts
# as the link answering.
urls() {
  grep -E '^https?://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}(:[0-9]+)?([/?#][A-Za-z0-9._~:/?#@!$&()*+,;=%-]*)?$' |
    grep -vEi '^https?://[^/?#]*\.(local|internal|localhost)(:[0-9]+)?([/?#]|$)' || true
}

# check <kind> <url> <source> <body file> [curl option…]
check() {
  local kind=$1 url=$2 source=$3 body=$4 result
  shift 4
  result=$(curl -sS -o "$body" --max-time 20 -A 'Mozilla/5.0 (sante)' \
    --proto '=http,https' "$@" \
    -w '%{http_code}\t%{time_total}' --url "$url" 2>/dev/null) || result=$'000\t0'
  printf '%s\t%s\t%s\t%s\n' "$kind" "$result" "$url" "$source"
}
export -f check

# check_all <kind> [curl option…]: checks the "url<TAB>source" lines of stdin,
# eight at a time. Each result is one short write to a file opened in append
# mode, so lines don't mix.
check_all() {
  local kind=$1
  shift
  tr '\t\n' '\0\0' | xargs -0 -n 2 -P 8 bash -c '
    kind=$1; shift
    url=${@: -2:1}; source=${@: -1}
    check "$kind" "$url" "$source" /dev/null "${@:1:$#-2}"
  ' _ "$kind" "$@"
}

# Every image, video and PDF of a page's HTML (stdin), as absolute URLs. The media
# list isn't public (/api/media answers 403), so the pages are what tells which
# files a visitor gets. A srcSet is cut at its spaces, as a browser does: an
# unencoded space in a file name shows up here as a broken URL. new URL()
# encodes the accents that urls() would refuse.
media_of() {
  node -e '
    const html = require("node:fs").readFileSync(0, "utf8");
    const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&#x27;/g, "\u0027").replace(/&amp;/g, "&");
    const found = new Set();
    const add = (value) => {
      if (!value || value.startsWith("data:")) return;
      try {
        const url = new URL(value, process.argv[1]);
        url.hash = "";
        found.add(url.href);
      } catch {}
    };
    for (const [tag, name] of html.matchAll(/<(img|source|video|link|a)\b[^>]*>/gi)) {
      const attr = (key) => decode(tag.match(new RegExp(`\\s${key}="([^"]*)"`, "i"))?.[1] ?? "");
      if (name.toLowerCase() === "a") {
        if (/\.pdf([?#]|$)/i.test(attr("href"))) add(attr("href"));
      } else if (name.toLowerCase() === "link") {
        if (/icon/i.test(attr("rel"))) add(attr("href"));
      } else {
        add(attr("src"));
        add(attr("poster"));
      }
      for (const key of ["srcset", "imagesrcset"])
        for (const candidate of attr(key).split(/,\s+/)) add(candidate.trim().split(/\s+/)[0]);
    }
    console.log([...found].join("\n"));
  ' "$1"
}

pages=$(curl -fsS --max-time 20 --proto '=https' --url "$site/sitemap.xml" | grep -o '<loc>[^<]*</loc>' | sed 's/<[^>]*>//g' | urls)

# Every http(s) string in the globals and public collections, minus this site.
# depth=0: related documents are read from their own collection, and loading
# them here makes the API refuse the journal (limitAnonymousQueries).
external=$(
  for path in globals/hero globals/about globals/contact globals/footer globals/navigation globals/settings projects experiences education companies schools technologies journal; do
    curl -fsS --max-time 20 --proto '=https' --url "$site/api/$path?locale=all&depth=0&limit=200" ||
      echo "not read, its links are not checked: /api/$path" >&2
  done | grep -oE 'https?://[^"\\[:space:]]+' | grep -vF "://$host" | grep -v '://www.w3.org/' | urls | sort -u
)

: >"$tmp/media"
: >"$out"

# Pages go one at a time: their response time is part of the report, and
# requests in parallel would slow each other down.
while IFS= read -r url; do
  [ -n "$url" ] || continue
  : >"$tmp/body"
  check page "$url" sitemap "$tmp/body" --compressed >>"$out"
  media_of "$url" <"$tmp/body" | urls | awk -v page="$url" '{ print $0 "\t" page }' >>"$tmp/media"
done <<<"$pages"

# One request per file, however many pages show it. The first byte is enough
# to know it's there, and keeps the videos out of the download.
awk -F'\t' '!seen[$1]++' "$tmp/media" | check_all media --range 0-0 >>"$out"
printf '%s\n' "$external" | awk 'NF { print $0 "\tcontent" }' | check_all external >>"$out"

n() { awk -F'\t' -v kind="$1" '$1 == kind' "$out" | wc -l | tr -d ' '; }
bad=$(awk -F'\t' '$2 !~ /^(2|3)/' "$out" | wc -l | tr -d ' ')
echo "$(n page) pages · $(n media) media files · $(n external) external links · $bad not answering 2xx/3xx → $out"
