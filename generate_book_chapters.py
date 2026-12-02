#!/usr/bin/env python3
"""Split every .txt in data/ into chapters and write books/<book>/<start>.json."""
import json
import re
from pathlib import Path

BASE = Path(__file__).parent
DATA_DIR = BASE / "data"
BOOKS_DIR = DATA_DIR / "books"
PER_FILE = 50

def split_book(src: Path) -> int:
    text = src.read_bytes().decode("gbk")
    text = text.replace("\r\n", "\n").replace("\r", "\n")

    pattern = re.compile(r"^(第\d+章)([^\n]*)$", re.M)
    matches = list(pattern.finditer(text))

    chapters = []
    for i, m in enumerate(matches):
        title = (m.group(1) + " " + m.group(2).strip()).strip()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        content = text[start:end].strip("\n").strip()
        chapters.append({"title": title, "content": content})

    out_dir = BOOKS_DIR / src.stem
    out_dir.mkdir(parents=True, exist_ok=True)
    for f in out_dir.glob("*.json"):
        f.unlink()

    for i in range(0, len(chapters), PER_FILE):
        chunk = chapters[i:i + PER_FILE]
        (out_dir / f"{i}.json").write_text(
            json.dumps(chunk, ensure_ascii=False, indent=2), encoding="utf-8"
        )

    book_meta = [{"index": i, "title": c["title"]} for i, c in enumerate(chapters)]
    (out_dir / "book_meta.json").write_text(
        json.dumps(book_meta, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    return len(chapters)

def main() -> None:
    for src in sorted(DATA_DIR.glob("*.txt")):
        n = split_book(src)
        print(f"{src.name}: {n} chapters -> {BOOKS_DIR / src.stem}")

if __name__ == "__main__":
    main()
