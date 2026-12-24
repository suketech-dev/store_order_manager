import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

interface BootSplashScreenProps {
  dbReady: boolean;
  onComplete: () => void;
}

export function BootSplashScreen({ dbReady, onComplete }: BootSplashScreenProps) {
  useEffect(() => {
    if (!dbReady) return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 450);
    return () => window.clearTimeout(timer);
  }, [dbReady, onComplete]);

  return (
    <div className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col items-center justify-center p-6 select-none">
      <div className="flex flex-col items-center text-center space-y-4">
        <img
          src="/icon.svg"
          alt="OrderDesk"
          className="w-16 h-16 rounded-2xl select-none"
          draggable={false}
        />

        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-white">
            OrderDesk
          </h1>
          <p className="text-xs font-mono text-[#737373]">
            v{__APP_VERSION__}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#8a8a8a] pt-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
          <span>{dbReady ? 'Ready' : 'Loading workspace...'}</span>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-[#525252] pt-2 whitespace-nowrap">
          <span className="text-white font-semibold">Splash</span>
          <span>›</span>
          <span>Home</span>
          <span>›</span>
          <span>Order</span>
        </div>
      </div>
    </div>
  );
}
