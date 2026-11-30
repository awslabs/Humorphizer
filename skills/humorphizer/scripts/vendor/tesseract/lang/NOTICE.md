# Vendored Tesseract language model

## What this is

`eng.traineddata.gz` is the English language model for the Tesseract OCR
engine, distributed as part of Google's `tessdata_fast` corpus. Humorphizer's
video-mode walkthrough uses this file at runtime for on-frame OCR via
`tesseract.js` (installed as an npm dependency, see `../../../package.json`).

## Origin

The file is redistributed unmodified from Google's official Tesseract
language data repository, gzip-compressed. Humorphizer never fetches it at
runtime.

- Source: https://github.com/tesseract-ocr/tessdata_fast, file `eng.traineddata`
- Revision: `923915d4ced2a7235221788285785a29c4a42d4a` (2017-09-14)
- Decompressed file: git blob SHA-1 `bbef4675053b5b468cdb477053e28b1c698ba08e`,
  4,113,088 bytes, identical to upstream
- Shipped `eng.traineddata.gz`: SHA-256
  `537bd938b3aef591a1f86e3af201d9c25cb60159064ed92cb14010f7325c92df`

## License

Apache License, Version 2.0

Copyright Google Inc. and the Tesseract contributors.

You may not use this file except in compliance with the License. You may
obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, this file is
distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.

## Why vendored, not fetched at runtime

1. No third-party network dependency at runtime. Networks that restrict
   outbound access to raw content hosts need no special provisioning.
2. Reproducible walkthroughs: the same OCR model runs on every host, every
   time, offline.
