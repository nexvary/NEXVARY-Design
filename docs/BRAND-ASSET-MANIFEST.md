# Official brand asset manifest

The owner provided `NEXVARY-Assets-WebP.zip` and approved integration into NEXVARY-Design, use in Nexvary products and redistribution with approved packages. See the [brand notice](../public/licenses/NEXVARY-BRAND.txt). Keep the original owner attachment as the high-resolution reference. The Git and runtime copies are reproducible distribution renditions.

The request described PNG filenames and checksums. The actual archive contains WebP files with the requested subject names and exact dimensions. The PNG hashes cannot authenticate the WebP representations. The table below pins the observed WebP bytes by SHA-256. ZIP CRC, member type and exact names, actual format, dimensions and frame count were checked. The script reads approved ZIP entries into memory and does not extract member paths.

| Original WebP | Dimensions | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| nexvary-day-background.webp | 3840 × 2560 | 534112 | `cb7a9347d5cf68590ed3f0b2372bc568cd1828dd778e265cfc51deedab415f67` |
| nexvary-night-background.webp | 3840 × 2560 | 392550 | `e8663009b53a7ac99d28b8456e443f1e226d3250c6238cfc975b5bf1fe96d3a3` |
| nexvary-corporate-seal.webp | 3072 × 3072 | 1110350 | `08726f10baedb970630488e605c4abe9518acb94cfcdf50557cb0b3885b8a2c2` |

Regenerate the WebP distribution with Python and Pillow using `python scripts/derive-brand-assets.py /path/to/NEXVARY-Assets-WebP.zip`. Reproduction of bytes requires the matching WebP encoder version. The script resizes with Lanczos and preserves the embedded ICC profile when present. PSNR below compares the encoded RGB pixels with the resized source RGB pixels at the resulting dimensions.

Archive SHA-256 1f52dd005ce2c43abe2b5e9f4fe7406cab713f2f3670d2f3fea559c54610134f. Pillow WebP codec 1.6.0.
| File | Dimensions | Bytes | Quality | RGB PSNR | SHA-256 |
| --- | --- | ---: | ---: | ---: | --- |
| nexvary-day-background-768.webp | 768 × 512 | 31430 | 77 | 34.35 dB | `d224f6b9932c4d434a8b4d6dc0d20515f7be724f2c59fed3d3bcfd67cf687eff` |
| nexvary-day-background-1280.webp | 1280 × 853 | 61898 | 79 | 37.48 dB | `0981076c9a748b7715c60df0d83d6c18d22d37d538ed28bd815a7e47daeb1a4f` |
| nexvary-day-background-1920.webp | 1920 × 1280 | 105882 | 81 | 40.12 dB | `e687bad96d80d1aa917f969560eaa6a32ee3479633cda77a895c83b439f5b2a2` |
| nexvary-day-background-2560.webp | 2560 × 1707 | 152268 | 82 | 41.62 dB | `f84ed74c8e890d651dcb5003e89ba9cdc7d06588e2b772b2c2009d5b4ae653d2` |
| nexvary-day-background-3840.webp | 3840 × 2560 | 223370 | 79 | 42.44 dB | `96492b6ae0604248025848e566105e8f4b8e5451ad7fd2ea675b307ffdeddfa7` |
| nexvary-night-background-768.webp | 768 × 512 | 25680 | 77 | 39.78 dB | `c28b228801ccb6b0a0a8a5a8f6fdbc74cf38950629e5333077fe9f0868582018` |
| nexvary-night-background-1280.webp | 1280 × 853 | 54058 | 79 | 41.62 dB | `a3019afea39317bbca7d83e9c848ee659aa8aa344847a422e18e81ad66fc1f47` |
| nexvary-night-background-1920.webp | 1920 × 1280 | 91102 | 81 | 43.30 dB | `9e3c06489519365d1f220f6523a236d045e8f76caae23c49ec3851047a29faf1` |
| nexvary-night-background-2560.webp | 2560 × 1707 | 124990 | 82 | 44.23 dB | `2ceb8e06af8092d87cbe8048b87428c6974cb207174809c6c0bbfe4932c036e5` |
| nexvary-night-background-3840.webp | 3840 × 2560 | 175508 | 79 | 44.75 dB | `e84a963013ab365da30ef4fa633bd444d5fd84e60b26f682a5dc8b15a9e18b76` |
| nexvary-corporate-seal.webp | 512 × 512 | 107654 | 91 | 34.64 dB | `145c78c676677bfa161ed7e11922ca879010ad9324ced2f19896e9266a9a6458` |
