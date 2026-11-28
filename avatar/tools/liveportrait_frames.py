"""
Renders the avatar frames with LivePortrait (https://github.com/KwaiVGI/LivePortrait),
an open source portrait animation model that runs locally on Apple Silicon.

Every frame is the same picture of Kevin with a different head pose, gaze or
expression, so the page can swap frames to make him look at the cursor, blink
and react while scrolling.

Usage (from any folder):
  PYTORCH_ENABLE_MPS_FALLBACK=1 <liveportrait-venv>/bin/python liveportrait_frames.py \
      --repo <LivePortrait checkout> --src avatar/kevin-avatar-1024.png --out <dir> --set test|full
"""
import argparse
import json
import os
import sys

import cv2
import numpy as np

YAWS = [-20, -13, -6.5, 0, 6.5, 13, 20]  # left to right on screen is decided after the test
PITCHES = [-9, 0, 9]


def frame_specs(kind):
    specs = []
    if kind == 'test':
        for yaw in (-20, 0, 20):
            specs.append((f't_yaw{yaw}', dict(yaw=yaw)))
        for pitch in (-9, 9):
            specs.append((f't_pitch{pitch}', dict(pitch=pitch)))
        specs.append(('t_closed', dict(eye=0.0)))
        specs.append(('t_eyeball_x15', dict(ex=15)))
        specs.append(('t_eyeball_y20', dict(ey=20)))
        specs.append(('t_wink', dict(wink=22)))
        specs.append(('t_wow', dict(eyebrow=18, lip=0.55)))
        specs.append(('t_smile', dict(smile=0.7, eye_mul=0.75)))
        specs.append(('t_think', dict(eyebrow=-12, ex=10, ey=18, lip=0.0)))
        return specs
    for yi, yaw in enumerate(YAWS):
        for pi, pitch in enumerate(PITCHES):
            base = dict(yaw=yaw, pitch=pitch, ex=yaw * 0.55, ey=-pitch * 1.2)
            specs.append((f'g_{yi}_{pi}_o', base))
            specs.append((f'g_{yi}_{pi}_c', dict(base, eye=0.0)))
    specs.append(('x_wink', dict(wink=22)))
    specs.append(('x_wow', dict(eyebrow=18, lip=0.55)))
    specs.append(('x_smile', dict(smile=0.7, eye_mul=0.75)))
    specs.append(('x_think', dict(eyebrow=-12, ex=10, ey=18, lip=0.0)))
    return specs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--repo', required=True)
    ap.add_argument('--src', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--set', default='test')
    ap.add_argument('--scale', type=float, default=2.5)
    a = ap.parse_args()

    src = os.path.abspath(a.src)
    out_dir = os.path.abspath(a.out)
    os.makedirs(out_dir, exist_ok=True)
    # LivePortrait resolves its weights relative to its own files, so no chdir is needed
    sys.path.insert(0, os.path.abspath(a.repo))

    from src.config.argument_config import ArgumentConfig
    from src.config.inference_config import InferenceConfig
    from src.config.crop_config import CropConfig
    from src.gradio_pipeline import GradioPipeline

    def partial_fields(cls, kw):
        return cls(**{k: v for k, v in kw.items() if hasattr(cls, k)})

    args = ArgumentConfig()
    pipe = GradioPipeline(
        inference_cfg=partial_fields(InferenceConfig, args.__dict__),
        crop_cfg=partial_fields(CropConfig, args.__dict__),
        args=args,
    )
    eye0, lip0 = pipe.init_retargeting_image(a.scale, 0.0, 0.0, input_image=src)
    print('source eye ratio', eye0, 'lip ratio', lip0, flush=True)

    meta = {'source': os.path.basename(src), 'eye_ratio': eye0, 'lip_ratio': lip0, 'frames': {}}
    for name, p in frame_specs(a.set):
        eye = p.get('eye', eye0 * p.get('eye_mul', 1.0))
        if 'eye' not in p and 'eye_mul' not in p:
            eye = eye0
        lip = p.get('lip', lip0)
        _, full = pipe.execute_image_retargeting(
            eye, lip,
            p.get('pitch', 0.0), p.get('yaw', 0.0), p.get('roll', 0.0),
            0.0, 0.0, 1.0,
            0.0, 0.0, 0.0, 0.0,
            p.get('smile', 0.0), p.get('wink', 0.0), p.get('eyebrow', 0.0),
            p.get('ex', 0.0), p.get('ey', 0.0),
            src, a.scale, True, True,
        )
        cv2.imwrite(os.path.join(out_dir, f'{name}.png'), cv2.cvtColor(np.asarray(full), cv2.COLOR_RGB2BGR))
        meta['frames'][name] = p
        print('wrote', name, flush=True)
    with open(os.path.join(out_dir, 'frames.json'), 'w') as f:
        json.dump(meta, f, indent=1)


if __name__ == '__main__':
    main()
