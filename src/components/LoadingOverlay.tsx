import React, { useEffect, useState } from 'react';
import { isPixiBundleReady, subscribeBundleProgress } from '../engine/PixiAssetLoader';

export const LoadingOverlay: React.FC = () => {
  const [pct, setPct] = useState<number>(() => (isPixiBundleReady() ? 1 : 0));
  const [visible, setVisible] = useState<boolean>(() => !isPixiBundleReady());

  useEffect(() => {
    if (isPixiBundleReady()) {
      setPct(1);
      setVisible(false);
      return;
    }
    const unsub = subscribeBundleProgress((p) => {
      setPct(p);
      if (p >= 1) {
        window.setTimeout(() => setVisible(false), 260);
      }
    });
    return unsub;
  }, []);

  if (!visible) return null;

  const displayPct = Math.min(100, Math.round(pct * 100));

  return (
    <div
      className="webgl-loading-curtain"
      style={{ opacity: pct >= 1 ? 0 : 1, pointerEvents: pct >= 1 ? 'none' : 'auto' }}
    >
      <div className="loading-card">
        <div className="loading-logo">R</div>
        <div style={{ fontSize: 16, fontWeight: 900, letterSpacing: '0.14em' }}>
          ECLIPSE BLADE // 蚀界斩影
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--text-dim)', fontFamily: 'ui-monospace, monospace' }}>
          正在装载 WebGL2 商业纹理与 80 帧角色图集...
        </div>
        <div className="loading-bar-track">
          <div className="loading-bar-fill" style={{ width: `${Math.max(6, displayPct)}%` }} />
        </div>
        <div style={{ fontSize: 13, fontWeight: 900, fontFamily: 'ui-monospace, monospace', color: 'var(--accent)' }}>
          {displayPct}%
        </div>
      </div>
    </div>
  );
};
