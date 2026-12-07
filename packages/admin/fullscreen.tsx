import { useEffect, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';

export function FullscreenButton({ enter, exit, unavailable }: { enter: string; exit: string; unavailable: string }) {
  const [enabled, setEnabled] = useState<boolean>();
  const [active, setActive] = useState(false);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    const update = () => setActive(Boolean(document.fullscreenElement));
    setEnabled(document.fullscreenEnabled !== false && typeof document.documentElement.requestFullscreen === 'function' &&
      typeof document.exitFullscreen === 'function');
    update();
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  async function toggle() {
    setRefused(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setRefused(true);
    }
  }

  return <>
    <button type="button" className="icon-button" disabled={enabled !== true} onClick={() => void toggle()}>
      {active ? <Minimize aria-hidden="true" size={17} /> : <Maximize aria-hidden="true" size={17} />}
      {active ? exit : enter}
    </button>
    {(enabled === false || refused) && <p role="status">{unavailable}</p>}
  </>;
}
