# Smart Image Compressor

Crop and resize a still image before upload. A small browser ES module with no runtime dependencies. Jobs run one at a time to limit simultaneous canvas allocations.

## Registry installation

After publication, run the following in your application directory.

```sh
npm install @mfmukut/smart-image-compressor
```

## Install from this folder

Use Node.js 20+ for development. To install into a different app, run the following from its root, replacing the path with your local checkout.

```sh
npm install ../smart-image-compressor
```

## Run the demo

From the package root, start a local static server with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the editor](http://127.0.0.1:8080/examples/). Select an image, adjust the four crop coordinates, choose a byte limit and click **Compress**. Download the preview or reset the crop with **Full image**. Stop the server with Ctrl+C.

## Use with a bundler

```js
import { compressImage } from '@mfmukut/smart-image-compressor';

document.querySelector('input[type=file]').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  const { blob, width, height } = await compressImage(file, {
    type: 'image/jpeg', maxBytes: 512 * 1024, maxEdge: 1600
  });
  console.log(width, height, blob.size);
};
```

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| maxEdge | 1920 | Longest side in pixels, 1–8192. Never upscales. |
| maxBytes | 1048576 | Positive integer. Encoding retries at smaller sizes and rejects if impossible. |
| type | image/webp | JPEG, WebP or PNG MIME type. JPEG uses a white background. |
| quality | 0.86 | Starting quality in (0, 1]. PNG ignores quality. |
| crop | full image | Integer decoded pixels, e.g. `{x:0,y:0,width:100,height:80}`. |
| keepOriginal | false | Allow an unchanged, same-format source when it fits and is no larger than the new encoding. |

The promise returns a Blob in `blob`, pixel dimensions and an `original` flag. Handle rejected promises for invalid input, decoding errors and missing encoders. Requires a browser with createImageBitmap and canvas.toBlob. Output sizes vary by browser. Animation is flattened when re-encoded. Decoding full-size files can exhaust memory even with small output limits.

No upload or analytics code is included. Original files may retain metadata. Do not rely on this library to sanitize files or replace server-side checks.

## Test

```sh
npm install
npx playwright install chromium
npm test
```

For an installed Google Chrome, use `BROWSER_CHANNEL=chrome npm test`. Tests generate a two-color image and serve the demo through intercepted requests.

## License

MIT
