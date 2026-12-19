"""Build both self-contained browser games from the shared art and audio."""
from pathlib import Path
import runpy

ROOT = Path(__file__).resolve().parent

if __name__ == "__main__":
    for script, target in [
        ("english/src/bundle.py", "dist/index.html"),
        ("src/bundle.py", "ToyRush.html"),
    ]:
        runpy.run_path(str(ROOT / script), run_name="__main__")
        print(f"Built {target} ({(ROOT / target).stat().st_size:,} bytes)")
