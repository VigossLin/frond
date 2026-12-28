# linkshort Glossary

Canonical domain language for the URL shortener (zero implementation details).

- **ShortLink**: Immutable mapping from a unique **ShortCode** to a target URL and optional expiration timestamp. _Avoid_: link object, record
- **ShortCode**: 6–8 character Base62 identifier serving as both public URL path and primary key. _Avoid_: key, hash, token
- **RedirectHit**: A single redirect event recorded against a **ShortLink**. _Avoid_: click log, visit row
- **Scratchpad**: The `.gitignore`d `scratch/` directory reserved for disposable probes and demos. _Avoid_: temp folder, demo dir
