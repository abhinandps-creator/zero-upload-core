# ZeroUpload 2.0 upgrade notes

- Existing tool slugs are preserved; 46 additional slugs are registered with no duplicate slug collisions.
- New routes rewrite to the shared static shell at /extended-tool/ and initialize their own title, description and canonical URL from the route slug.
- Browser-local processing is used for selected files and entered content.
- PDF, Excel, QR/barcode and JavaScript minification features load open-source libraries on demand from jsDelivr. Those library files use visitor bandwidth but selected documents remain in the browser.
- The background remover performs flat-color keying, not AI segmentation.
- PDF optimization uses PDF object streams and does not guarantee smaller output.
- URL redirect inspection is constrained by browser CORS.
- CI checks JavaScript syntax, existing core unit tests, tool route registration, sitemap coverage and homepage links.
