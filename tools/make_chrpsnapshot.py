#!/usr/bin/env python3
from __future__ import annotations

import html
import os
import re
import shutil
import sys
import urllib.parse


ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_ROOT = os.path.join(
    ROOT, "chrp-page-snapshot", "learnerspoint.org"
)  # downloaded by wget
SRC_HTML = os.path.join(SRC_ROOT, "certified-human-resource-practitioner--chrp.html")

OUT_PUBLIC = os.path.join(ROOT, "public", "chrp")
OUT_HTML = os.path.join(OUT_PUBLIC, "index.html")


def _strip_scripts(html_text: str) -> str:
    # Remove all script tags (prevents executing 3rd-party bundles)
    html_text = re.sub(r"<script\b[^>]*>.*?</script>", "", html_text, flags=re.I | re.S)
    # Remove modulepreload/preload for JS chunks
    html_text = re.sub(
        r"<link\b[^>]*rel=(\"|')(modulepreload|preload)(\"|')[^>]*>",
        lambda m: "" if "_next/static/chunks" in m.group(0) else m.group(0),
        html_text,
        flags=re.I | re.S,
    )
    return html_text


def _rewrite_next_static_paths(html_text: str) -> str:
    # Move asset root from "/_next/..." to "/chrp/_next/..."
    html_text = html_text.replace('href="/_next/', 'href="/chrp/_next/')
    html_text = html_text.replace("href=/_next/", "href=/chrp/_next/")
    html_text = html_text.replace('src="/_next/', 'src="/chrp/_next/')
    html_text = html_text.replace("src=/_next/", "src=/chrp/_next/")
    # Also handle the already-relative css href="_next/..."
    html_text = html_text.replace('href="_next/', 'href="/chrp/_next/')
    html_text = html_text.replace('src="_next/', 'src="/chrp/_next/')
    return html_text


_NEXT_IMAGE_RE = re.compile(
    r"""(?P<prefix>(src|imageSrcSet)=["'])/_next/image\?url=(?P<url>[^&"']+)(?P<rest>[^"']*)(?P<suffix>["'])""",
    flags=re.I,
)


def _decode_next_image_urls(html_text: str) -> str:
    """
    Replace Next.js image optimizer URLs with their original upstream URL.
    Example:
      /_next/image?url=https%3A%2F%2F...&w=128&q=75  -> https://...
    """

    def repl(match: re.Match[str]) -> str:
        url_enc = match.group("url")
        # HTML may contain entities like &amp; elsewhere; url part is percent-encoded.
        upstream = urllib.parse.unquote(url_enc)
        upstream = html.escape(upstream, quote=True)
        return f'{match.group("prefix")}{upstream}{match.group("suffix")}'

    return _NEXT_IMAGE_RE.sub(repl, html_text)


_NEXT_IMAGE_ENCODED_RE = re.compile(
    r"""(?P<prefix>\s(?:src|srcSet)=["'])(?P<path>(?:/?chrp)?/?_next/image%3Furl=)(?P<url>[^&"']+)(?P<rest>[^"']*)(?P<suffix>["'])""",
    flags=re.I,
)


def _decode_next_image_urls_percent_encoded(html_text: str) -> str:
    """
    Wget sometimes percent-encodes the "?" in "/_next/image?..." into "/_next/image%3F...".
    Decode that too, and drop srcSet (it often becomes corrupted).
    """

    def repl(match: re.Match[str]) -> str:
        url_enc = match.group("url")
        upstream = urllib.parse.unquote(url_enc)
        upstream = urllib.parse.unquote(upstream)  # occasionally double-encoded
        upstream = html.escape(upstream, quote=True)

        attr_prefix = match.group("prefix")
        if "srcset" in attr_prefix.lower():
            return ""  # drop broken srcSet entirely
        return f'{attr_prefix}{upstream}{match.group("suffix")}'

    return _NEXT_IMAGE_ENCODED_RE.sub(repl, html_text)


def _pretty_minimal(html_text: str) -> str:
    # Put tags on their own lines for easier editing.
    html_text = html_text.replace("><", ">\n<")
    return html_text


def _copy_tree(src: str, dst: str) -> None:
    if os.path.exists(dst):
        shutil.rmtree(dst)
    shutil.copytree(src, dst)


def main() -> int:
    if not os.path.exists(SRC_HTML):
        print(f"Missing source HTML at {SRC_HTML}", file=sys.stderr)
        return 1

    os.makedirs(OUT_PUBLIC, exist_ok=True)

    with open(SRC_HTML, "r", encoding="utf-8", errors="replace") as f:
        html_text = f.read()

    html_text = _strip_scripts(html_text)
    html_text = _decode_next_image_urls(html_text)
    html_text = _decode_next_image_urls_percent_encoded(html_text)
    html_text = _rewrite_next_static_paths(html_text)
    html_text = _pretty_minimal(html_text)

    with open(OUT_HTML, "w", encoding="utf-8") as f:
        f.write(html_text)

    # Copy only CSS + media fonts (skip JS chunks entirely).
    src_static = os.path.join(SRC_ROOT, "_next", "static")
    dst_static = os.path.join(OUT_PUBLIC, "_next", "static")
    os.makedirs(dst_static, exist_ok=True)

    _copy_tree(os.path.join(src_static, "css"), os.path.join(dst_static, "css"))
    _copy_tree(os.path.join(src_static, "media"), os.path.join(dst_static, "media"))

    # Copy favicon for the snapshot
    fav_src = os.path.join(SRC_ROOT, "favicon.ico")
    if os.path.exists(fav_src):
        shutil.copy2(fav_src, os.path.join(OUT_PUBLIC, "favicon.ico"))

    print(f"Wrote {OUT_HTML}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

