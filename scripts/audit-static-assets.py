"""Check the specific passive icons and brand assets distributed by NEXVARY."""
import hashlib
from pathlib import Path
import re
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
SVG_NAMESPACE = "{http://www.w3.org/2000/svg}"
PASSIVE_ATTRIBUTES = {
    "svg": {"viewBox", "fill"},
    "g": {"fill", "stroke", "stroke-linecap", "stroke-linejoin"},
    "path": {"d", "fill", "stroke", "stroke-linecap", "stroke-linejoin"},
    "circle": {"cx", "cy", "r", "fill", "stroke"},
}
PATTERNS = {
    "viewBox": r"[\d.\s-]+",
    "cx": r"[\d.-]+",
    "cy": r"[\d.-]+",
    "r": r"[\d.]+",
    "d": r"[MmZzLlHhVvCcSsQqTtAaEe0-9.,+\s-]+",
    "stroke": r"(?:#[a-fA-F0-9]{3,8}|none)",
    "fill": r"(?:#[a-fA-F0-9]{3,8}|none)",
    "stroke-linecap": r"round",
    "stroke-linejoin": r"round",
}


def inspect_svg(path):
    if path.is_symlink():
        raise ValueError(f"Symlinked SVG asset: {path.name}")
    data = path.read_bytes()
    if len(data) > 64 * 1024 or re.search(rb"<!\s*(?:DOCTYPE|ENTITY)\b", data, re.I):
        raise ValueError(f"Unexpected SVG declaration: {path.name}")
    icon = ElementTree.fromstring(data)
    if icon.tag != SVG_NAMESPACE + "svg":
        raise ValueError(f"Unexpected SVG root: {path.name}")
    for element in icon.iter():
        name = element.tag.removeprefix(SVG_NAMESPACE)
        if not element.tag.startswith(SVG_NAMESPACE) or name not in PASSIVE_ATTRIBUTES:
            raise ValueError(f"Unexpected SVG element in {path.name}")
        for key, value in element.attrib.items():
            if key not in PASSIVE_ATTRIBUTES[name] or not re.fullmatch(PATTERNS[key], value.strip()):
                raise ValueError(f"Unexpected SVG attribute in {path.name}: {key}")
        if (element.text or "").strip() or (element.tail or "").strip():
            raise ValueError(f"Unexpected SVG text in {path.name}")


def inspect_artwork():
    manifest = (ROOT / "docs/BRAND-ASSET-MANIFEST.md").read_text()
    renditions = dict(re.findall(r"^\| (nexvary-[\w-]+\.webp) \| \d+ × \d+ \| \d+ \| [0-9]+ \| [\d.]+ dB \| `([a-f0-9]{64})` \|$", manifest, re.M))
    files = list((ROOT / "packages/admin/brand").glob("*.webp")) + list((ROOT / "public/brand").glob("*.webp"))
    if len(files) != 11 or {file.name for file in files} != set(renditions):
        raise ValueError("Unexpected distribution-artwork inventory")
    for path in files:
        if path.is_symlink():
            raise ValueError(f"Symlinked artwork: {path.name}")
        contents = path.read_bytes()
        if contents[:4] != b"RIFF" or contents[8:12] != b"WEBP" or hashlib.sha256(contents).hexdigest() != renditions[path.name]:
            raise ValueError(f"Artwork identity mismatch: {path.name}")
    return len(files)


def main():
    icons = sorted((ROOT / "packages/icons/assets/redirects").glob("*.svg"))
    if len(icons) != 12:
        raise ValueError("Unexpected redirect icon inventory")
    for icon in icons:
        inspect_svg(icon)
    print(f"Verified {len(icons)} passive SVGs and {inspect_artwork()} pinned WebP distribution assets.")


if __name__ == "__main__":
    main()
