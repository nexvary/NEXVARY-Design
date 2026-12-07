"""Check the specific passive icons and brand assets distributed by NEXVARY."""
import hashlib
from pathlib import Path
import re
import sys
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
SVG_NAMESPACE = "{http://www.w3.org/2000/svg}"
PASSIVE_ATTRIBUTES = {
    "svg": {"viewBox", "fill"},
    "g": {"fill", "stroke", "stroke-linecap", "stroke-linejoin"},
    "path": {"d", "fill", "stroke", "stroke-linecap", "stroke-linejoin"},
    "circle": {"cx", "cy", "r", "fill", "stroke"},
}
PACKAGED_ATTRIBUTES = {
    "svg": PASSIVE_ATTRIBUTES["svg"] | {"width", "height", "class", "focusable", "aria-hidden", "data-icon",
                                        "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin"},
    "path": PASSIVE_ATTRIBUTES["path"] | {"data-icon-layer", "fill-rule", "stroke-width"},
    "defs": set(),
    "linearGradient": {"id", "x1", "x2", "y1", "y2", "gradientUnits"},
    "stop": {"offset", "stop-color"},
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
PACKAGED_PATTERNS = dict(PATTERNS, **{
    "fill": r"(?:#[a-fA-F0-9]{3,8}|none|currentColor|url\(#[\w:-]+\))",
    "stroke": r"(?:#[a-fA-F0-9]{3,8}|currentColor|none)",
    "width": r"24", "height": r"24", "class": r"nx-icon", "focusable": r"false", "aria-hidden": r"true",
    "data-icon": r"[a-z][a-z0-9-]*", "data-icon-layer": r"housing|face|detail", "fill-rule": r"evenodd",
    "id": r"[\w:-]+", "gradientUnits": r"objectBoundingBox", "stop-color": r"#[a-fA-F0-9]{6}",
    **dict.fromkeys(["x1", "x2", "y1", "y2", "offset", "stroke-width"], r"[\d.]+"),
})


def inspect_svg(path, packaged=False):
    if path.is_symlink():
        raise ValueError(f"Symlinked SVG asset: {path.name}")
    data = path.read_bytes()
    if len(data) > 64 * 1024 or re.search(rb"<!\s*(?:DOCTYPE|ENTITY)\b", data, re.I):
        raise ValueError(f"Unexpected SVG declaration: {path.name}")
    icon = ElementTree.fromstring(data)
    if icon.tag != SVG_NAMESPACE + "svg":
        raise ValueError(f"Unexpected SVG root: {path.name}")
    attributes = PACKAGED_ATTRIBUTES if packaged else PASSIVE_ATTRIBUTES
    patterns = PACKAGED_PATTERNS if packaged else PATTERNS
    ids = set()
    references = set()
    for element in icon.iter():
        name = element.tag.removeprefix(SVG_NAMESPACE)
        if not element.tag.startswith(SVG_NAMESPACE) or name not in attributes:
            raise ValueError(f"Unexpected SVG element in {path.name}")
        for key, value in element.attrib.items():
            if key not in attributes[name] or not re.fullmatch(patterns[key], value.strip()):
                raise ValueError(f"Unexpected SVG attribute in {path.name}: {key}")
            if key == "id":
                if value in ids:
                    raise ValueError(f"Duplicate SVG gradient ID in {path.name}")
                ids.add(value)
            if value.startswith("url(#"):
                references.add(value[5:-1])
        if (element.text or "").strip() or (element.tail or "").strip():
            raise ValueError(f"Unexpected SVG text in {path.name}")
    if packaged and (ids != references or icon.attrib.get("data-icon") != path.stem):
        raise ValueError(f"Unexpected packaged icon name or gradient references: {path.name}")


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
    if "--packaged-icons" in sys.argv:
        packaged = sorted((ROOT / "packages/icons/dist/assets/icons").glob("*.svg"))
        if not packaged:
            raise ValueError("The packed icon catalog is absent")
        for icon in packaged:
            inspect_svg(icon, packaged=True)
        print(f"Verified {len(packaged)} packed SVGs with local gradient references only.")


if __name__ == "__main__":
    main()
