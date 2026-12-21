import argparse
import os
import subprocess
import sys

def main():
    parser = argparse.ArgumentParser(description="Run local Wav2Lip inference preserving exact input audio.")
    parser.add_argument("--face", required=True, help="Path to presenter video")
    parser.add_argument("--audio", required=True, help="Path to exact voiceover audio")
    parser.add_argument("--outfile", required=True, help="Output MP4 path")
    args = parser.parse_args()

    wav2lip_dir = os.environ.get(
        "WAV2LIP_DIR",
        os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models", "Wav2Lip")),
    )
    inference_py = os.path.join(wav2lip_dir, "inference.py")
    checkpoint = os.environ.get(
        "WAV2LIP_CHECKPOINT",
        os.path.join(wav2lip_dir, "checkpoints", "wav2lip_gan.pth"),
    )

    if not os.path.exists(inference_py):
        sys.stderr.write(f"Wav2Lip inference.py not found at {inference_py}\n")
        sys.exit(1)
    if not os.path.exists(checkpoint):
        sys.stderr.write(f"Wav2Lip checkpoint not found at {checkpoint}\n")
        sys.exit(1)

    cmd = [
        sys.executable,
        inference_py,
        "--checkpoint_path",
        checkpoint,
        "--face",
        args.face,
        "--audio",
        args.audio,
        "--outfile",
        args.outfile,
    ]
    res = subprocess.run(cmd, cwd=wav2lip_dir)
    sys.exit(res.returncode)

if __name__ == "__main__":
    main()
