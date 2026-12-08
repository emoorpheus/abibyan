#!/usr/bin/env python3
"""Restores the backed-up Round 73 neural voice bank (src/speech.js + tools/eq_fir.npy).

Usage:
  python3 tools/restore_voice.py [--build]
"""
import os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BK = os.path.join(ROOT, 'assets', 'voice_backup')
ver = 'v77' if '--v77' in sys.argv else 'v73'
sp_src = os.path.join(BK, f'speech_{ver}.js')
eq_src = os.path.join(BK, 'eq_fir_v73.npy')

if not os.path.exists(sp_src) or not os.path.exists(eq_src):
    sys.exit(f'Missing backup files in assets/voice_backup/ ({ver})')

shutil.copy2(sp_src, os.path.join(ROOT, 'src', 'speech.js'))
shutil.copy2(eq_src, os.path.join(ROOT, 'tools', 'eq_fir.npy'))
print(f'Restored src/speech.js ({ver}) and tools/eq_fir.npy from backup.')

if '--build' in sys.argv:
    subprocess.run([sys.executable, os.path.join(ROOT, 'build.py')], check=True)
