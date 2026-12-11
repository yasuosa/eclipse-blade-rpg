import React, { useEffect, useRef } from 'react';
import { Eye, Maximize2 } from 'lucide-react';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { HERO_KITS, HERO_ORDER, HeroId } from '../data/gameData';

interface AsciiGalleryPanelProps {
  heroId: HeroId;
  onSelectHero: (id: HeroId) => void;
  onOpenFullscreen: () => void;
}

const CHARS = ' .:-=+*#%@MW';

export const AsciiGalleryPanel: React.FC<AsciiGalleryPanelProps> = ({
  heroId,
  onSelectHero,
  onOpenFullscreen,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const kit = HERO_KITS[heroId];

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let alive = true;
    const img = new Image();
    img.src = ASSETS_MANIFEST.portraits[heroId];

    img.onload = () => {
      if (!alive) return;
      // Match portrait's true 1:1 square aspect ratio so characters NEVER distort!
      const cols = 64;
      const rows = 44;
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const octx = off.getContext('2d')!;
      octx.drawImage(img, 0, 0, cols, rows);
      const data = octx.getImageData(0, 0, cols, rows).data;

      let t = 0;
      const draw = () => {
        if (!alive) return;
        t += 0.03;
        const W = cvs.width;
        const H = cvs.height;
        ctx.fillStyle = '#05040a';
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.globalAlpha = 0.34;
        ctx.drawImage(img, 0, 0, W, H);
        ctx.restore();

        const cw = W / cols;
        const ch = H / rows;
        ctx.font = `700 ${Math.floor(ch * 0.94)}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (let y = 0; y < rows; y++) {
          const glitch = Math.sin(t * 2.4 + y * 0.35) > 0.96 ? (Math.random() - 0.5) * 8 : 0;
          for (let x = 0; x < cols; x++) {
            const o = (y * cols + x) * 4;
            const lum = (0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]) / 255;
            if (lum < 0.12) continue;
            const ci = Math.min(CHARS.length - 1, Math.floor(lum * CHARS.length));
            ctx.fillStyle = lum > 0.68 ? '#ffffff' : kit.accent;
            ctx.globalAlpha = 0.25 + lum * 0.72;
            ctx.fillText(CHARS[ci], x * cw + cw * 0.5 + glitch, y * ch + ch * 0.5);
          }
        }
        ctx.globalAlpha = 1;
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    };

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [heroId, kit.accent]);

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="panel-h2">
            <Eye size={18} color="var(--accent)" />
            全屏交互首页预览 // INTERACTIVE ASCII HOME
          </div>
          <div className="panel-sub">
            完整保留「5 秒模糊→清晰 + 电流卡断 + 滚轮虚拟切世界 + 眨眼视差 + 领域展开」全屏首页！
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {HERO_ORDER.map((id) => (
            <button
              key={id}
              className={`btn-ghost ${id === heroId ? 'active' : ''}`}
              onClick={() => onSelectHero(id)}
            >
              {HERO_KITS[id].name.split('·')[0].trim()}
            </button>
          ))}
          <button className="btn-primary" style={{ padding: '7px 14px', fontSize: 12 }} onClick={onOpenFullscreen}>
            <Maximize2 size={14} /> 展开全屏互动首页
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0' }}>
        <div style={{ width: 'min(480px, 100%)', aspectRatio: '1 / 1', borderRadius: 12, overflow: 'hidden', border: `1px solid ${kit.accent}`, background: '#05040a' }}>
          <canvas ref={canvasRef} width={520} height={520} style={{ width: '100%', height: '100%', display: 'block' }} />
        </div>
      </div>
    </>
  );
};
