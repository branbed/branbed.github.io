# BranBed
Static, bilingual entrance to articles authored and translated on note.

- `publication.csv` remains the curated publication index (Date,ID,Title,URL).
- `journal/previews.json` is generated display metadata, not source content.
- `language.js` controls the JP/EN selection on all pages. The explicit URL parameter `?lang=ja` or `?lang=en` has priority over the stored browser preference.
- The Journal uses the metadata from public Japanese and English note pages. EN cards without a verified translation link to the original article.

## Refreshing previews
From an environment that can reach the public note website, after updating the existing CSV or to pick up new automatic translations:

```sh
python scripts/refresh-previews.py
```

The script reads the public page language and Open Graph metadata, generates the cache, and preserves last-known metadata on retrieval failures. A non-zero exit reports incomplete refresh. The user can continue maintaining only the existing publication index; the cache must not be edited as source content. No copy of the full article is kept. Run this command in the normal publishing pipeline where outbound note access is supported; automatic refresh is not yet configured at this migration stage.

Offline cache validation:
```sh
python scripts/refresh-previews.py --check
```

## Craft

Craft shows 開発中 / Under Development while its `room-list` in `craft/index.html` contains no `room-item` articles. When a work is ready, create its own page under `craft/` and add a real `room-item` to the list; the status disappears automatically. The original list layout and anonymized example markup are retained in `templates/craft-items.html` with no unpublished project names. The template is not linked from the site.

## Hosting

GitHub Pages serves the repository root. Retain CNAME and .nojekyll. The legacy journal.html, about.html, books.html, tools.html, and history.html URLs redirect to their corresponding new sections. The original site is preserved in the pre-migration tag.
