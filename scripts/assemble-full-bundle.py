"""Stage a verified owner bundle, then optionally append installed-app evidence and create the zip."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import zipfile

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('candidate', type=Path)
parser.add_argument('bundle', type=Path)
parser.add_argument('--evidence', type=Path)
parser.add_argument('--preview', type=Path)
parser.add_argument('--zip', type=Path)
args = parser.parse_args()
manifest = json.loads((args.candidate / 'candidate.json').read_text())
if manifest['version'] != '1.0.0-rc.4':
    raise SystemExit('Expected the RC.4 candidate.')
checks = dict(line.split('  ', 1)[::-1] for line in (args.candidate / 'SHA256SUMS').read_text().splitlines())
for file, expected in checks.items():
    path = args.candidate / file
    if path.name != file:
        raise SystemExit(f'Invalid candidate file: {file}')
    with path.open('rb') as candidate_file:
        if hashlib.file_digest(candidate_file, 'sha256').hexdigest() != expected:
            raise SystemExit(f'Invalid candidate checksum: {file}')
args.bundle.mkdir(parents=True, exist_ok=True)
for file in ('SHA256SUMS', *checks):
    shutil.copy2(args.candidate / file, args.bundle / file)
for file in (root / 'tools/full-installation').iterdir():
    if file.is_file():
        shutil.copy2(file, args.bundle / file.name)
shutil.copy2(root / 'docs/INTEGRATION-GUIDE.md', args.bundle / 'INTEGRATION-GUIDE.md')
shutil.copy2(root / 'docs/FULL-INSTALLATION.md', args.bundle / 'FULL-INSTALLATION.md')
shutil.copy2(root / "tools/debian/configure-server.sh", args.bundle / "configure-server.sh")
shutil.copytree(root / 'public/licenses', args.bundle / 'licenses', dirs_exist_ok=True)
if args.evidence:
    shutil.copytree(args.evidence, args.bundle / 'screenshots', dirs_exist_ok=True)
if args.preview:
    destination = args.bundle / 'preview'
    shutil.copytree(args.preview, destination / 'dist', dirs_exist_ok=True)
    for item in ['owner.mjs', 'serve.mjs', 'Start-NEXVARY-Design.cmd', 'Stop-NEXVARY-Design.cmd', 'start.sh', 'stop.sh']:
        shutil.copy2(args.bundle / item, destination / item)
files = sorted(path for path in args.bundle.rglob('*') if path.is_file() and path.name != 'BUNDLE-SHA256SUMS')
lines = []
for path in files:
    with path.open('rb') as file:
        lines.append(f"{hashlib.file_digest(file, 'sha256').hexdigest()}  {path.relative_to(args.bundle).as_posix()}")
checksums = args.bundle / 'BUNDLE-SHA256SUMS'
checksums.write_text('\n'.join(lines) + '\n', encoding='ascii')
if args.zip:
    with zipfile.ZipFile(args.zip, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for path in [*files, checksums]:
            archive.write(path, path.relative_to(args.bundle).as_posix())
    with zipfile.ZipFile(args.zip) as archive:
        if archive.testzip() or len(archive.namelist()) != len(files) + 1:
            raise SystemExit('Bundle ZIP did not pass integrity verification.')
    print(f'Validated {args.zip.name}, {len(files) + 1} files.')
