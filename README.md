# Tripfolio

Create a branded PDF itinerary for a travel client, with a cover photo, a day-by-day plan, accommodation, meals, pricing and booking terms. Everything from editing to PDF export runs in your browser. No sign-up or subscription is required.

**[Download the free editor](https://github.com/1994vinaykumar/tripfolio/releases/latest/download/Tripfolio.html)** · [View the four-page Goa itinerary](docs/Goa-Sample.pdf) · [Release files](https://github.com/1994vinaykumar/tripfolio/releases/latest)

<p>
  <img src="docs/cover.jpg" width="32%" alt="Goa itinerary cover with a beach photograph, dates and guest details">
  <img src="docs/days.jpg" width="32%" alt="Two days with plans, hotel details and meals">
  <img src="docs/pricing.jpg" width="32%" alt="Family quote, inclusions, exclusions and agency contact details">
</p>

[Photograph credits and licences](docs/PHOTOS.md) · These previews show cropped photographs from the example PDF. The customer, agency and price are fictional.

## Try it in a minute

1. Download **Tripfolio.html** above and open the saved file in a recent version of Chrome or Edge on your computer. Keep the file on your device.
2. Open **Agency** and replace the sample details with your business name, logo and contact information.
3. Change the traveller and dates in **Trip**. Use the live preview to check your changes, then select **Download PDF**.

You can work offline with your own images and the 16 included Goa and Kerala photos. Search online when you need new images. Saved drafts can be reused as templates for future quotes.

## Build a quote

1. Select **New trip** for a blank document or edit the four-day Goa example. Enter the traveller, destination, departure and cover details.
2. In **Days**, add, reorder or remove days. Include the actual stays and meals. Dates and night counts assume consecutive calendar days.
3. Enter the full price including currency and its basis in **Pricing**. Use one inclusion or exclusion per line. Add booking and cancellation notes.
4. Add your agency contact details and logo in **Agency**. Review all pages before sending. **Download PDF** creates a customer copy with selectable text.
5. Use **Save copy** to keep an editable .trip.json file. **Open** restores one. Customer details are stored in plain text. Keep these files private.

## Data and photography

One draft autosaves locally where browser storage is available. New trips and opening a file replace it. File URLs and private browsing can limit storage. Save a copy before closing. The portable file contains the example only. Client information is never required to search for a photo.

The starter catalogue includes 16 [credited photographs](docs/PHOTOS.md). Online searches send the entered query to Wikimedia services, with Openverse as a fallback. These services see normal connection details and may throttle requests. Results are limited to a subset of JPEGs labelled CC BY or CC0. Check the original file page, author, licence and any subject restrictions before use. Automated filters cannot confirm rights. Titles and licence names are links on the final pages. Uploaded images have no automatic credit, so use your own photos or ones authorised for this purpose. Logos should be PNG. The editor normalises uploads using the browser and crops photographs centrally.

The PDF uses Latin fonts and supports the Indian rupee symbol. Unsupported text, including most emoji and Indian scripts, blocks export. Very long single-line headings shrink to fit. Keep them short. Up to 90 days fit the editor. Large documents depend on device memory.

## Run from source

Clone the repository and serve the web folder from its root.

```sh
git clone https://github.com/1994vinaykumar/tripfolio.git
cd tripfolio
python3 -m http.server 8954 --bind 127.0.0.1 --directory web
```

Open [the local editor](http://127.0.0.1:8954/) on the same computer.

## Rebuild and test

Use Node 22 or later. There is no package installation step.

```sh
node tests/pdf.mjs docs/Goa-Sample.pdf
node portable.mjs
```

The web folder is independent of other systems. The local server is for development. Use HTTPS and JavaScript MIME types for .mjs on a static host if publishing later. Do not publish saved drafts.

The portable build writes `docs/Tripfolio.html` and refreshes the photo credits. The HTML is distributed as a release asset.

## Contributing

[Report a problem](https://github.com/1994vinaykumar/tripfolio/issues/new) or [contribute a fix or destination photo](CONTRIBUTING.md). Use fictional customer data in all examples. See [security reporting](SECURITY.md) for private disclosures.

## Licence and credits

Tripfolio code is available under [AGPL-3.0-only](LICENSE). Included photos, fonts and libraries retain their own licences.

PDF generation uses pdf-lib 1.17.1 and @pdf-lib/fontkit 1.1.1 (MIT). Preview uses Mozilla PDF.js 4.10.38 (Apache 2.0). See web/lib for licence texts. DM Sans and Fraunces use the SIL Open Font License, included in web/fonts. Photos retain their respective licences.
