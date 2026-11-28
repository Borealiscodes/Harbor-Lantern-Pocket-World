import { Q16 } from "./pocket_world_core.mjs";

export const VIEW_W = 480;
export const VIEW_H = 272;

export class CLUT8Framebuffer {
  constructor(width = VIEW_W, height = VIEW_H) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint8Array(width * height);
    this.palette = new Uint32Array(256);
    this._buildGothicPalette();
  }
  _buildGothicPalette() {
    for (let i = 0; i < 64; i++) {
      const r = (8 + (i * 22) / 63) | 0;
      const g = (12 + (i * 30) / 63) | 0;
      const b = (22 + (i * 48) / 63) | 0;
      this.palette[i] = (255 << 24) | (b << 16) | (g << 8) | r;
    }
    for (let i = 0; i < 64; i++) {
      const r = (45 + (i * 210) / 63) | 0;
      const g = (24 + (i * 155) / 63) | 0;
      const b = (12 + (i * 65) / 63) | 0;
      this.palette[64 + i] = (255 << 24) | (b << 16) | (g << 8) | r;
    }
    for (let i = 0; i < 64; i++) {
      const r = (80 + (i * 175) / 63) | 0;
      const g = (10 + (i * 45) / 63) | 0;
      const b = (18 + (i * 55) / 63) | 0;
      this.palette[128 + i] = (255 << 24) | (b << 16) | (g << 8) | r;
    }
    for (let i = 0; i < 64; i++) {
      const v = (60 + (i * 195) / 63) | 0;
      this.palette[192 + i] = (255 << 24) | (v << 16) | (v << 8) | v;
    }
  }
  clear(colorIndex = 4) { this.pixels.fill(colorIndex & 0xff); }
  pset(x, y, colorIndex) {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
      this.pixels[y * this.width + x] = colorIndex & 0xff;
    }
  }
  fillRect(x, y, w, h, colorIndex) {
    const x0 = Math.max(0, x | 0), y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.width, (x + w) | 0), y1 = Math.min(this.height, (y + h) | 0);
    const c = colorIndex & 0xff;
    for (let py = y0; py < y1; py++) {
      this.pixels.fill(c, py * this.width + x0, py * this.width + x1);
    }
  }
  drawLine(x0, y0, x1, y1, colorIndex) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    while (true) {
      this.pset(x0, y0, colorIndex);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  presentToRGBA32(targetUint32) {
    const px = this.pixels, pal = this.palette, len = px.length;
    for (let i = 0; i < len; i++) {
      targetUint32[i] = pal[px[i]];
    }
  }
}

export class LanternNormalLitSurface {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.heightMap = new Uint8Array(width * height);
  }
  generateBrickRelief(brickW = 16, brickH = 8) {
    for (let y = 0; y < this.height; y++) {
      const row = (y / brickH) | 0;
      const offset = (row & 1) * (brickW >> 1);
      const localY = y % brickH;
      for (let x = 0; x < this.width; x++) {
        const localX = (x + offset) % brickW;
        const isMortar = localX === 0 || localY === 0;
        const grain = ((x * 73856093) ^ (y * 19349663)) & 15;
        this.heightMap[y * this.width + x] = isMortar ? 24 : 180 + grain;
      }
    }
  }
  renderLitFacade(fb, offsetX, offsetY, lanternX, lanternY, radius = 155) {
    const rSqMax = radius * radius;
    const hm = this.heightMap, w = this.width, h = this.height;
    const fbPx = fb.pixels, fbW = fb.width, fbH = fb.height;
    for (let y = 1; y < h - 1; y++) {
      const screenY = offsetY + y;
      if (screenY < 0 || screenY >= fbH) continue;
      const dy = lanternY - screenY, dySq = dy * dy;
      if (dySq > rSqMax) continue;
      const rowOff = y * w, fbRowOff = screenY * fbW;
      for (let x = 1; x < w - 1; x++) {
        const screenX = offsetX + x;
        if (screenX < 0 || screenX >= fbW) continue;
        const dx = lanternX - screenX, distSq = dx * dx + dySq;
        if (distSq >= rSqMax) { fbPx[fbRowOff + screenX] = 6; continue; }
        const idx = rowOff + x;
        const nx = hm[idx - 1] - hm[idx + 1];
        const ny = hm[idx - w] - hm[idx + w];
        const atten = (((rSqMax - distSq) * 52) / rSqMax) | 0;
        const bump = (nx * dx + ny * dy) >> 10;
        const shade = atten + bump;
        fbPx[fbRowOff + screenX] = 64 + (shade < 0 ? 0 : shade > 63 ? 63 : shade);
      }
    }
  }
}

export class VerletScarf {
  constructor(anchorXQ16, anchorYQ16, segments = 6, segLenQ16 = Q16.fromFloat(5.0)) {
    this.segLenQ16 = segLenQ16;
    this.nodes = [];
    for (let i = 0; i < segments; i++) {
      const x = anchorXQ16 - i * segLenQ16;
      this.nodes.push({ x, y: anchorYQ16, oldX: x, oldY: anchorYQ16 });
    }
  }
  step(anchorXQ16, anchorYQ16, windXQ16, gravityYQ16 = Q16.fromFloat(0.28)) {
    this.nodes[0].x = anchorXQ16;
    this.nodes[0].y = anchorYQ16;
    const dampingQ16 = 60293;
    for (let i = 1; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const vx = Q16.mul(n.x - n.oldX, dampingQ16);
      const vy = Q16.mul(n.y - n.oldY, dampingQ16);
      n.oldX = n.x; n.oldY = n.y;
      n.x = (n.x + vx + windXQ16) | 0;
      n.y = (n.y + vy + gravityYQ16) | 0;
    }
    for (let iter = 0; iter < 3; iter++) {
      this.nodes[0].x = anchorXQ16;
      this.nodes[0].y = anchorYQ16;
      for (let i = 0; i < this.nodes.length - 1; i++) {
        const a = this.nodes[i], b = this.nodes[i + 1];
        const dx = b.x - a.x, dy = b.y - a.y;
        const distQ16 = Q16.fromFloat(Math.hypot(Q16.toFloat(dx), Q16.toFloat(dy)));
        if (distQ16 === 0) continue;
        const diffQ16 = Q16.div(distQ16 - this.segLenQ16, distQ16);
        const offsetX = Q16.mul(dx, diffQ16), offsetY = Q16.mul(dy, diffQ16);
        if (i > 0) { a.x = (a.x + (offsetX >> 1)) | 0; a.y = (a.y + (offsetY >> 1)) | 0; }
        b.x = (b.x - (offsetX >> 1)) | 0; b.y = (b.y - (offsetY >> 1)) | 0;
      }
    }
  }
  render(fb, colorIndex = 172) {
    for (let i = 0; i < this.nodes.length - 1; i++) {
      fb.drawLine(this.nodes[i].x >> 16, this.nodes[i].y >> 16, this.nodes[i + 1].x >> 16, this.nodes[i + 1].y >> 16, colorIndex);
    }
  }
}

export function solveTwoBoneLimbQ16(hipX, hipY, len1, len2, angle1Rad, angle2RelRad) {
  const kneeX = (hipX + Q16.mul(len1, Q16.fromFloat(Math.cos(angle1Rad)))) | 0;
  const kneeY = (hipY + Q16.mul(len1, Q16.fromFloat(Math.sin(angle1Rad)))) | 0;
  const totalAngle = angle1Rad + angle2RelRad;
  const footX = (kneeX + Q16.mul(len2, Q16.fromFloat(Math.cos(totalAngle)))) | 0;
  const footY = (kneeY + Q16.mul(len2, Q16.fromFloat(Math.sin(totalAngle)))) | 0;
  return { hipX, hipY, kneeX, kneeY, footX, footY };
}
