# Contributing to Tripfolio

Describe the workflow you want to improve and how to reproduce the issue. Include the browser, operating system and Tripfolio version. Use the built-in example or fictional details. Keep client drafts, agency credentials and real travel documents private.

## Code changes

1. Fork the project and make a branch for one change.
2. Run the editor from source as described in the README. Test both a phone width and a desktop width.
3. Run `node tests/pdf.mjs` and `node portable.mjs` from the project root. Check the generated editor in a browser.
4. In your pull request, describe what you tested and attach an anonymised example if it helps. Keep the generated HTML out of Git.

## Destination photos

Include a link to the original source, the exact creator credit, title and applicable licence. Prefer landscape photos with a clear focal point and a width of at least 1,280 pixels. Use CC BY or CC0 material that can be redistributed and cropped. Confirm any other permissions needed for people, landmarks or brands. Leave out private metadata and unlicensed hotel marketing photos.

Keep existing IDs stable so old drafts can find their photos. Add the image under `web/images`, register its metadata in `web/library.mjs` and run the tests and portable build to refresh the credit list. Check the cover crop and PDF credit links before submitting.

Code contributions use the project's AGPL-3.0-only licence. Keep the original licences and credits with third-party assets.
