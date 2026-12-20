"""Build Margin from the tracked extension directory with Python 3.9+."""
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "extension"
files = [
    "manifest.json", "chat.js", "placement.js", "page.css", "popup.css", "popup.html", "popup.js",
    "practice.css", "practice.html", "practice.js", "reader.js", "state.js", "theme.js",
    "icons/16.png", "icons/32.png", "icons/48.png", "icons/128.png",
    "vendor/auto-render.min.js", "vendor/katex.min.js", "vendor/KaTeX-LICENSE.txt",
]


def build():
    manifest = json.loads((SOURCE / "manifest.json").read_text(encoding="utf-8"))
    output = ROOT / "dist" / f"Margin-{manifest['version']}.zip"
    output.parent.mkdir(exist_ok=True)
    contents = {name: (SOURCE / name).read_bytes() for name in files}
    with ZipFile(output, "w") as archive:
        for name, data in contents.items():
            info = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(output) as archive:
        if archive.testzip() or any(archive.read(k) != v for k, v in contents.items()):
            raise ValueError("ZIP verification failed")
    print(output)


if __name__ == "__main__":
    build()
