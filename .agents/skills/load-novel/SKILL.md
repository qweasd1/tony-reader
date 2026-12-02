---
name: load-novel
description: Load a new Chinese novel into the tony-reader app by splitting its .txt (GBK encoded) into per-chapter JSON files and registering it at the top of data/meta.json. Use when adding a new book.
---

# Split novel into chapters

## Steps

1. Ensure the source `.txt` is in `data/` (GBK encoded).
2. Run the splitter:
   ```bash
   python generate_book_chapters.py
   ```
   This decodes GBK, splits on lines matching `^第\d+章[^\n]*$`, writes `data/books/<book>/<start>.json` (50 chapters per file) and `data/books/<book>/book_meta.json`.
3. Update `data/meta.json`: add the new book at the TOP of the `books` array:
   ```json
   { "title": "<book>", "bookId": "<book>", "author": "<author>" }
   ```
   - If the author is unknown, ask the user before writing.
   - Keep existing entries, just prepend the new one.
4. Verify: `data/books/<book>/book_meta.json` exists and `meta.json` lists the new book first.
