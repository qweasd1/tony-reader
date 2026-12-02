---
description: Load a new novel into the tony-reader app
---

Use the load-novel skill to load the novel at ${input:novelPath}.

Steps:
1. Ensure the source `.txt` is in `data/` (GBK encoded).
2. Run `python generate_book_chapters.py`.
3. Update `data/meta.json`: add the new book at the TOP of the `books` array. If the author is unknown, ask the user before writing.
4. Verify `data/books/<book>/book_meta.json` exists and `meta.json` lists the new book first.
