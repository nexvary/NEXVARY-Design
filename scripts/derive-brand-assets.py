"""Derive local brand artwork from the owner's verified WebP archive."""
import hashlib
import io
import math
from pathlib import Path
import sys
import zipfile

from PIL import Image, ImageChops, ImageStat, features

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    "nexvary-day-background.webp": ((3840, 2560), "cb7a9347d5cf68590ed3f0b2372bc568cd1828dd778e265cfc51deedab415f67"),
    "nexvary-night-background.webp": ((3840, 2560), "e8663009b53a7ac99d28b8456e443f1e226d3250c6238cfc975b5bf1fe96d3a3"),
    "nexvary-corporate-seal.webp": ((3072, 3072), "08726f10baedb970630488e605c4abe9518acb94cfcdf50557cb0b3885b8a2c2"),
}


def digest(contents):
    return hashlib.sha256(contents).hexdigest()


def read_sources(archive_path):
    with zipfile.ZipFile(archive_path) as archive:
        entries = archive.infolist()
        if (
            len(entries) != len(SOURCES)
            or {entry.filename for entry in entries} != set(SOURCES)
            or any(entry.file_size > 2_000_000 or (entry.external_attr >> 16) & 0o170000 != 0o100000 for entry in entries)
        ):
            raise ValueError("Unexpected ZIP members")
        originals = {}
        for name, (size, expected) in SOURCES.items():
            content = archive.read(name)  # CRC checked during decompression, no paths extracted.
            image = Image.open(io.BytesIO(content))
            if image.format != "WEBP" or image.size != size or digest(content) != expected or image.n_frames != 1:
                raise ValueError(f"Unexpected image: {name}")
            image.load()
            originals[name] = image
        return originals


def derive(source, width, quality):
    height = round(source.height * width / source.width)
    reference = source.convert("RGB").resize((width, height), Image.Resampling.LANCZOS)
    result = io.BytesIO()
    reference.save(result, format="WEBP", quality=quality, method=6, icc_profile=source.info.get("icc_profile", b""))
    compressed = result.getvalue()
    decoded = Image.open(io.BytesIO(compressed)).convert("RGB")
    mse = sum(value ** 2 for value in ImageStat.Stat(ImageChops.difference(reference, decoded)).rms) / 3
    psnr = 20 * math.log10(255 / math.sqrt(mse)) if mse else math.inf
    return compressed, height, psnr


def main():
    archive_path = Path(sys.argv[1])
    originals = read_sources(archive_path)
    print(f"Archive SHA-256 {digest(archive_path.read_bytes())}. Pillow WebP codec {features.version('webp')}.")
    print("| File | Dimensions | Bytes | Quality | RGB PSNR | SHA-256 |")
    print("| --- | --- | ---: | ---: | ---: | --- |")
    for name, image in originals.items():
        seal = "seal" in name
        widths = [(512, 91)] if seal else [(768, 77), (1280, 79), (1920, 81), (2560, 82), (3840, 79)]
        for width, quality in widths:
            data, height, score = derive(image, width, quality)
            if not seal and len(data) > width * 155:
                raise ValueError(f"Responsive rendition exceeded its encoding budget: {name} at {width}px")
            filename = name if seal else f"{Path(name).stem}-{width}.webp"
            directory = ROOT / ("public/brand" if seal else "packages/admin/brand")
            directory.mkdir(parents=True, exist_ok=True)
            (directory / filename).write_bytes(data)
            print(f"| {filename} | {width} × {height} | {len(data)} | {quality} | {score:.2f} dB | `{digest(data)}` |")


if __name__ == "__main__":
    main()
