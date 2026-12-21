import cors from 'cors';
import { execFile, spawnSync } from 'child_process';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '..');
const WORK_DIR = path.join(__dirname, 'workspace');
fs.mkdirSync(WORK_DIR, { recursive: true });

const app = express();
const upload = multer({ dest: path.join(WORK_DIR, 'uploads') });
app.use(cors());
app.use(express.json({ limit: '50mb' }));

function cmdExists(cmd, args = ['--version']) {
  const res = spawnSync(cmd, args, { encoding: 'utf8' });
  return res.status === 0;
}

function detectGpu() {
  const res = spawnSync('nvidia-smi', ['--query-gpu=name', '--format=csv,noheader'], { encoding: 'utf8' });
  if (res.status === 0 && res.stdout.trim()) return res.stdout.trim().split('\n')[0];
  return null;
}

function getCapabilities() {
  const ffmpegAvailable = cmdExists('ffmpeg', ['-version']);
  const pythonCmd = cmdExists('python3') ? 'python3' : cmdExists('python') ? 'python' : null;
  const remotionAvailable = fs.existsSync(path.join(FRONTEND_ROOT, 'node_modules', '.bin', 'remotion'));
  const wav2lipPath = process.env.WAV2LIP_DIR || path.join(__dirname, 'models', 'Wav2Lip');
  const sadtalkerPath = process.env.SADTALKER_DIR || path.join(__dirname, 'models', 'SadTalker');

  const wav2lipReady = Boolean(pythonCmd) && fs.existsSync(path.join(wav2lipPath, 'inference.py'));
  const sadtalkerReady = Boolean(pythonCmd) && fs.existsSync(path.join(sadtalkerPath, 'inference.py'));

  return {
    online: true,
    ffmpegAvailable,
    remotionAvailable,
    pythonAvailable: Boolean(pythonCmd),
    pythonCmd,
    gpuName: detectGpu(),
    wav2lipReady,
    sadtalkerReady,
    message: 'Local Processing Engine is running on http://localhost:4848',
  };
}

app.get('/api/health', (_req, res) => {
  res.json(getCapabilities());
});

// Local Remotion CLI MP4 Render (No Watermark, Free Local Render)
app.post('/api/render/remotion', (req, res) => {
  const { project } = req.body || {};
  if (!project) return res.status(400).json({ error: 'Missing project payload.' });

  const jobId = `job-${Date.now()}`;
  const propsFile = path.join(WORK_DIR, `${jobId}-props.json`);
  const outFile = path.join(WORK_DIR, `${jobId}.mp4`);
  fs.writeFileSync(propsFile, JSON.stringify({ project }), 'utf8');

  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const args = [
    'remotion',
    'render',
    'src/remotion/index.ts',
    'PromoMaster',
    outFile,
    `--props=${propsFile}`,
    '--codec=h264',
    '--audio-codec=aac',
  ];

  execFile(npxCmd, args, { cwd: FRONTEND_ROOT, maxBuffer: 1024 * 1024 * 20 }, (err, _stdout, stderr) => {
    if (err || !fs.existsSync(outFile)) {
      return res.status(500).json({
        error: `Remotion CLI render failed: ${stderr || err?.message || 'Unknown error'}`,
      });
    }
    res.sendFile(outFile);
  });
});

// Local Wav2Lip Video + Exact Audio Lip-Sync
app.post('/api/ai/wav2lip', upload.fields([{ name: 'video', maxCount: 1 }, { name: 'audio', maxCount: 1 }]), (req, res) => {
  if (req.body?.consentConfirmed !== 'true') {
    return res.status(403).json({ error: 'Explicit likeness consent is required.' });
  }
  const caps = getCapabilities();
  if (!caps.wav2lipReady || !caps.pythonCmd) {
    return res.status(503).json({
      error:
        'Wav2Lip repository/checkpoint not found. Clone Wav2Lip into local-engine/models/Wav2Lip (or set WAV2LIP_DIR) and download the checkpoint as documented in README.md.',
    });
  }

  const videoFile = req.files?.video?.[0];
  const audioFile = req.files?.audio?.[0];
  if (!videoFile || !audioFile) {
    return res.status(400).json({ error: 'Both video and audio files are required.' });
  }

  const outFile = path.join(WORK_DIR, `wav2lip-${Date.now()}.mp4`);
  const script = path.join(__dirname, 'ai', 'run_wav2lip.py');

  execFile(
    caps.pythonCmd,
    [script, '--face', videoFile.path, '--audio', audioFile.path, '--outfile', outFile],
    { maxBuffer: 1024 * 1024 * 20 },
    (err, _stdout, stderr) => {
      if (err || !fs.existsSync(outFile)) {
        return res.status(500).json({ error: `Wav2Lip failed: ${stderr || err?.message}` });
      }
      res.sendFile(outFile);
    }
  );
});

// Local SadTalker Photo + Exact Audio Talking Presenter
app.post('/api/ai/sadtalker', upload.fields([{ name: 'image', maxCount: 1 }, { name: 'audio', maxCount: 1 }]), (req, res) => {
  if (req.body?.consentConfirmed !== 'true') {
    return res.status(403).json({ error: 'Explicit likeness consent is required.' });
  }
  const caps = getCapabilities();
  if (!caps.sadtalkerReady || !caps.pythonCmd) {
    return res.status(503).json({
      error:
        'SadTalker repository/checkpoint not found. Clone SadTalker into local-engine/models/SadTalker (or set SADTALKER_DIR) as documented in README.md.',
    });
  }

  const imageFile = req.files?.image?.[0];
  const audioFile = req.files?.audio?.[0];
  if (!imageFile || !audioFile) {
    return res.status(400).json({ error: 'Both image and audio files are required.' });
  }

  const outFile = path.join(WORK_DIR, `sadtalker-${Date.now()}.mp4`);
  const script = path.join(__dirname, 'ai', 'run_sadtalker.py');

  execFile(
    caps.pythonCmd,
    [script, '--image', imageFile.path, '--audio', audioFile.path, '--outfile', outFile],
    { maxBuffer: 1024 * 1024 * 20 },
    (err, _stdout, stderr) => {
      if (err || !fs.existsSync(outFile)) {
        return res.status(500).json({ error: `SadTalker failed: ${stderr || err?.message}` });
      }
      res.sendFile(outFile);
    }
  );
});

const PORT = process.env.PORT || 4848;
app.listen(PORT, () => {
  console.log(`PromoForge Local Engine listening on http://localhost:${PORT}`);
  console.log('Detected capabilities:', getCapabilities());
});
