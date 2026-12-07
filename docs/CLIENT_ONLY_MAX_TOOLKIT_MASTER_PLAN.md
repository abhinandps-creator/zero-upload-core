# ZeroUpload — Client-Only Maximum Toolkit Master Plan

## Product promise

ZeroUpload is a privacy-first, installable, browser-based toolbox. User-selected file contents are processed on the user's device. No account, application backend, conversion API, upload endpoint, remote file storage, or server-side conversion is required.

**Important deployment truth:** A public website must be served from somewhere. Static HTML/CSS/JS/WASM/PWA assets still require static hosting and incur some page-asset bandwidth. This architecture eliminates backend compute, file-upload bandwidth, per-conversion API usage, and server-side file storage. It cannot honestly promise zero hosting, zero bytes transferred, or zero network activity. After the app and required engines are cached, supported tools can work offline.

## Non-negotiable architecture rules

1. No file content, file names, previews, extracted text, or conversion results may be sent to a server.
2. No backend, serverless function, conversion API, database, user account, or remote storage is required for core tools.
3. No third-party runtime CDN dependencies. Bundle and self-host version-pinned libraries/WASM engines as static assets.
4. No remote fonts, trackers, session replay, ad scripts, or analytics by default. If analytics are ever added, make them optional, cookieless, and never include file data.
5. Use Web Workers for CPU-heavy work; use OffscreenCanvas where supported; use streaming/chunked processing when possible.
6. Use IndexedDB only for explicitly user-enabled local preferences/history/cache. Provide clear-all controls. Never persist user files by default.
7. Use Service Worker + manifest for PWA/offline support. Explain that first install/download requires network and storage.
8. Progressive enhancement: feature-detect APIs and show honest compatibility/size limits.
9. Never claim a tool is local until network inspection/tests verify that selected file contents never leave the device.
10. Avoid loading every engine on every page. Lazy-load only the engine needed by the selected tool to reduce initial download and bandwidth.
11. Respect browser memory limits; show file-size guidance and graceful errors. Large video/Office/OCR jobs may not be feasible on every device.
12. No cloud AI. AI-like local features are allowed only with opt-in, downloadable on-device models and clear model-size disclosure.

## Feature catalogue / roadmap

Legend: **P0** foundation; **P1** core high-demand; **P2** expanded; **P3** advanced/large-engine. The catalogue is a target backlog, not a claim that every item is implemented today.

### 1. PDF workspace
- P1: PDF merge, split, extract pages, delete pages, reorder pages, rotate pages, duplicate pages, crop pages, page-size change, PDF compress (lossless/quality modes where feasible), PDF to PNG/JPEG, images to PDF, PDF metadata viewer/editor, PDF page numbers, text watermark, image watermark, password-protect, decrypt files when user knows the password and library/browser permits, PDF repair attempts, PDF compare, PDF to text, extract embedded images, print-ready export.
- P2: PDF annotate, highlight, underline, strikeout, freehand draw, comments, stamps, fill forms, flatten forms, create blank PDF, add blank pages, headers/footers, Bates numbering, grayscale, deskew, optimize for web, PDF/A validation/conversion where feasible, attachments viewer, bookmarks/outline editor, page labels, redact with irreversible content removal and verification.
- P3: OCR scanned PDF using locally downloaded OCR language packs; PDF to DOCX/ODT/RTF; DOCX/ODT/RTF to PDF; advanced layout reconstruction; digital signature inspection and locally applied signatures where supported.
- Never imply a visual black rectangle is secure redaction; remove underlying content and verify output.

### 2. Image tools
- P1: resize, crop, rotate, flip, compress, convert PNG/JPEG/WebP/AVIF where browser codec supports it, image to PDF, batch convert, batch resize, batch compress, ZIP results, image preview, before/after comparison, target-size compression, quality slider, aspect-ratio lock, dimensions calculator, color picker, palette extractor, dominant colors, Base64 encode/decode, data-URL preview, favicon generator, social image resizer.
- P2: SVG to PNG/JPEG/WebP, PNG to SVG tracing (local engine, approximate), HEIC/HEIF conversion when decoder bundled, TIFF conversion, BMP conversion, ICO conversion, GIF optimize/resize/split frames, sprite sheet maker, contact sheet, collage, meme maker, watermark, blur/pixelate, annotate, background color replace, metadata/EXIF viewer and remover, orientation fix, compare images, perceptual hash, duplicate finder, QR create/read.
- P3: local background removal/segmentation, upscale, denoise, sharpen, face blur, OCR from images, local image model effects (large opt-in model download).

### 3. Video tools
- P2: trim/cut, merge, extract audio, mute, rotate, resize, crop, thumbnail capture, GIF creation, subtitle file inspect/edit, metadata viewer, frame extraction, contact sheet, convert supported browser codecs.
- P3: FFmpeg.wasm local transcode, compress, format conversion, audio normalization, subtitles burn-in, concatenate, speed change, reverse, split, watermark, crop/scale presets.
- Clearly disclose codec compatibility, large WASM downloads, memory usage, processing time, and mobile limitations.

### 4. Audio tools
- P1/P2: audio trim, merge, split, volume normalize, fade in/out, convert WAV/PCM and browser-supported formats, extract audio from video, metadata viewer/editor where format supports it, waveform preview, silence detection, channel conversion, sample-rate conversion, audio speed change.
- P3: MP3/AAC/FLAC/OGG conversion with local FFmpeg/LAME/Vorbis engines, noise reduction, voice activity detection, local speech-to-text with optional model download, spectrogram, ringtone maker.

### 5. Document and text tools
- P1: word/character/line counter, reading time, case converter, remove duplicate lines, sort lines, text diff, find/replace, whitespace cleaner, text reverse, slug generator, Markdown preview, Markdown to HTML, HTML to Markdown, Markdown to PDF (print/browser path), TXT tools, CSV preview/filter/sort, CSV to JSON, JSON to CSV, TSV converter.
- P2: DOCX text extraction and basic editing, XLSX/CSV preview and export, PPTX text extraction, ODT/ODS/ODP import/export where libraries support, HTML to PDF via browser print, HTML sanitizer/formatter, XML formatter/validator, YAML formatter/converter, TOML formatter, SQL formatter, LaTeX preview (local renderer only if bundled).
- P3: locally generated DOCX/XLSX/PPTX templates, document compare, local OCR, document metadata inspection, basic PDF/DOCX layout conversions with explicit fidelity warnings.

### 6. Developer toolkit
- P1: JSON formatter/minifier/validator, JSON tree viewer, JSON to CSV, CSV to JSON, XML formatter/validator, YAML formatter/converter, Base64 encode/decode, URL encode/decode, HTML encode/decode, JWT decoder (decode only; clearly state it does not verify signatures unless key and algorithm are supplied to a safe local verifier), UUID v4/v7 generator where crypto API supports, ULID generator, password/passphrase generator using crypto.getRandomValues, hash generator (SHA-256/384/512 Web Crypto), HMAC tool, timestamp converter, epoch converter, regex tester with ReDoS warnings/timeouts where possible, color converter HEX/RGB/HSL/HSV/CMYK approximation, CSS formatter/minifier, JS formatter/minifier, HTML formatter/minifier, SQL formatter, cron explainer/generator, user-agent parser (local), MIME lookup, URL parser, query-string builder, QR generator/reader, diff/patch viewer, Markdown editor, lorem ipsum generator, dummy data generator, HTTP status reference (offline reference).
- P2: bcrypt/Argon2 local WASM hashing, scrypt, SSH key format inspector (never upload), PEM/JWK parser, certificate viewer, CSR decoder, ASN.1 viewer, IPv4/IPv6 subnet calculator, CIDR calculator, DNS record syntax helper (no DNS lookup), robots.txt generator, sitemap XML generator, .htaccess snippets, CSP builder, Open Graph preview, favicon package generator, manifest generator, cron next-run calculator, semver comparator, code formatter for more languages.
- Security: never log or persist secrets; warn users not to paste production secrets; cryptographic randomness must use Web Crypto, not Math.random.

### 7. Calculators and converters
- General: percentage, fraction/decimal, ratio, average, rounding, scientific, date difference, age, time duration, business days, time zones (offline static data may become stale), unit converter, data storage units, speed, temperature, length, area, volume, weight, pressure, energy, power, torque, cooking measures.
- Finance: simple/compound interest, EMI, loan amortization, mortgage, APR approximation, savings goal, inflation, discount, markup/margin, profit/loss, VAT/GST, sales tax, tip, split bill, currency arithmetic with user-entered rates (no live FX API), SIP, lump-sum investment, CAGR, ROI, break-even, salary/hourly conversion.
- India: GST inclusive/exclusive, HSN helper (offline dataset may be stale), income tax estimator with selectable tax year and clearly maintained slabs, salary CTC/in-hand estimate, PF estimate, gratuity, EMI, stamp duty estimate only with user-entered rates.
- Health/fitness: BMI, BMR, TDEE, pace, calories, ideal-weight ranges; informational only and not medical diagnosis.
- Education: GPA/CGPA, marks/percentage, grade, weighted average, exam score target.
- Engineering: Ohm's law, resistor series/parallel, voltage/current/power, frequency/wavelength, binary/hex/decimal, scientific notation.

### 8. Generators and creative utilities
- QR code and barcode (supported formats), password/passphrase, UUID, random number, dummy data, color palettes, gradients, CSS shadows, border radius, SVG shapes, favicons, Open Graph images (SVG/Canvas), CSS animation snippets, ASCII art, hash/checksum, invoice/receipt templates exported locally, calendar/ICS file generator, vCard generator, robots.txt, sitemap.xml, web manifest.

### 9. Privacy and file inspection
- EXIF viewer/remover, PDF metadata viewer/remover, document metadata inspector, audio/video metadata viewer, file signature/MIME inspector, checksum/hash, duplicate file finder (user-selected files only), archive listing/extraction for supported formats, local file comparison, secure local temporary-workspace cleanup, privacy/network disclosure page.
- Do not claim forensic secure deletion from SSD/browser storage; explain browser storage limitations.

### 10. Archive tools
- P2: ZIP create/extract, ZIP inspect, batch download as ZIP, TAR inspect/create where feasible, GZIP compress/decompress, Brotli local compression, 7z/RAR extraction only if an appropriate browser-compatible library and licensing permit; no password cracking.
- Warn about archive bombs and enforce configurable entry count, expanded-size and path traversal protections.

### 11. PWA and app experience
- Installable PWA, offline shell, cache versioning, storage usage display, cache clear, dark/light/system theme, keyboard navigation, accessible labels, reduced-motion support, responsive mobile layout, drag/drop, paste image from clipboard, file picker, multi-file queue, pause/cancel where worker permits, progress, retry, download all, recent tools, favorites, tool search, category filters, related tools, command palette, shareable tool URL (not file contents), local preferences export/import.

### 12. SEO and discoverability
- One genuinely useful static landing page per supported tool; unique title/description/H1/instructions/examples/FAQs/limitations; internal links and breadcrumbs; sitemap and robots; canonical URLs; Open Graph/Twitter metadata; WebApplication/SoftwareApplication/BreadcrumbList structured data only when accurate; semantic HTML; accessible performance budgets; image dimensions and lazy loading; descriptive alt text; human-reviewed documentation; changelog; privacy/security page; compatibility matrix; public methodology explaining local processing.
- Do not create thin doorway pages, fake reviews/ratings, fake author credentials, keyword stuffing, autogenerated near-duplicate pages, or unsupported "best/#1" claims. Rankings are not guaranteed.

## Suggested technical stack (choose after inspecting current source)
- Keep the current static site architecture and progressively modularize it.
- Vanilla JS modules or existing framework already used; do not migrate frameworks without a measured reason.
- Web APIs: File, Blob, ArrayBuffer, Streams, Canvas, OffscreenCanvas, Web Workers, Web Crypto, IndexedDB, Cache Storage, Service Worker, CompressionStream/DecompressionStream when available.
- Libraries to evaluate and bundle locally: pdf-lib, PDF.js, JSZip, fflate, pako, browser-image-compression, EXIF reader/writer, QR libraries, SheetJS (check licensing), Mammoth (DOCX extraction), DOMPurify, Prettier standalone, Monaco only if editor need justifies size, FFmpeg.wasm, Tesseract.js with optional language packs.
- Review each dependency's license, maintenance, bundle size, supply-chain risk, CSP requirements, browser support and local-only behavior before adding it.
- Lazy-load heavy modules and workers per tool; never ship all engines on the homepage.

## Performance and bandwidth budgets
- Keep the initial homepage shell very small (target under 100 KB compressed excluding browser cache and essential icons; measure rather than assume).
- Tool-specific JS should load only on the tool page and only when used.
- Large WASM engines and OCR/model packs must be optional, cached locally, and clearly show download size before download.
- No remote runtime calls for conversion. Static asset downloads still consume bandwidth once and hosting still serves those assets.
- Avoid unnecessary prefetching, autoplay, third-party widgets, and huge UI frameworks.
- Measure Lighthouse/Core Web Vitals and real-device memory/performance; do not promise universal speed.

## Quality gates before release
- Automated unit tests for calculators, encoders, parsers and format transformations.
- Browser tests for every tool's input/output, errors, cancel and download behavior.
- Network tests proving file bytes, file names and extracted content never leave the browser.
- CSP and dependency audit; pinned dependencies and lockfile.
- Accessibility checks, keyboard-only flows, mobile layout tests.
- PWA offline tests after first successful cache.
- Validate generated files with independent readers where possible.
- Document supported formats, maximum practical file sizes and known limitations.
- Never deploy unfinished tools as working tools; label roadmap items as planned.

## Delivery sequence
1. Audit the actual repository and map current tools to this catalogue.
2. Preserve main branch; implement on `feat/client-only-max-toolkit`.
3. Establish shared file queue, worker protocol, error handling, download and privacy test harness.
4. Add high-demand lightweight tools first (developer, calculators, image).
5. Add PDF engine and PDF workflows.
6. Add archive, audio/video, OCR and optional local-model features last.
7. Generate real tool pages and SEO metadata only for tools that pass tests.
8. Run build, browser, privacy/network, accessibility and performance checks before opening a pull request.

## Definition of done for each tool

- Works without account or backend.
- Processing is local and verified by network tests.
- Clear input/output format and size limits.
- Accessible, responsive UI with progress/error states.
- No unnecessary dependencies or background downloads.
- Download/export works and temporary memory is released.
- Documentation and SEO metadata are accurate.
