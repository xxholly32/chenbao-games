// Encode each complete Blender pose as a cell. Avoid per-frame decoding on iPad.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
for (let pet = 0; pet < 4; pet++) {
  execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    'render/' + pet + '-%02d.png',
    '-vf',
    'tile=12x5',
    '-frames:v',
    '1',
    '-c:v',
    'libwebp',
    '-quality',
    '90',
    'assets/figure' + pet + '.webp',
  ])
}
