import argparse
import glob
import os
import shutil
import subprocess
import sys

def main():
    parser = argparse.ArgumentParser(description="Run local SadTalker inference from presenter photo + exact audio.")
    parser.add_argument("--image", required=True, help="Path to presenter photo")
    parser.add_argument("--audio", required=True, help="Path to exact voiceover audio")
    parser.add_argument("--outfile", required=True, help="Output MP4 path")
    args = parser.parse_args()

    sadtalker_dir = os.environ.get(
        "SADTALKER_DIR",
        os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models", "SadTalker")),
    )
    inference_py = os.path.join(sadtalker_dir, "inference.py")
    if not os.path.exists(inference_py):
        sys.stderr.write(f"SadTalker inference.py not found at {inference_py}\n")
        sys.exit(1)

    result_dir = os.path.join(os.path.dirname(args.outfile), "sadtalker_tmp")
    os.makedirs(result_dir, exist_ok=True)

    cmd = [
        sys.executable,
        inference_py,
        "--driven_audio",
        args.audio,
        "--source_image",
        args.image,
        "--result_dir",
        result_dir,
        "--still",
        "--preprocess",
        "full",
    ]
    res = subprocess.run(cmd, cwd=sadtalker_dir)
    if res.returncode != 0:
        sys.exit(res.returncode)

    mp4s = sorted(glob.glob(os.path.join(result_dir, "**", "*.mp4"), recursive=True), key=os.path.getmtime)
    if not mp4s:
        sys.stderr.write("SadTalker finished without producing an MP4.\n")
        sys.exit(1)

    shutil.copy2(mp4s[-1], args.outfile)

if __name__ == "__main__":
    main()
