import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
await mkdir('public/icons', { recursive: true })
for (const [file, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['maskable-512.png', 512],
]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#175d49"/><text x="238" y="340" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="700" font-size="300" letter-spacing="-25">a.</text></svg>`
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(`public/icons/${file}`)
}
