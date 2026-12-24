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
    <div className="min-h-screen bg-[#f7f8fa] text-[#111827] flex flex-col items-center justify-center p-6 select-none">
      <div className="flex flex-col items-center text-center space-y-4">
        <img
          src="/icon.svg"
          alt="OrderDesk"
          className="w-16 h-16 rounded-2xl shadow-sm select-none"
          draggable={false}
        />

        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-[#111827]">
            OrderDesk
          </h1>
          <p className="text-xs font-mono text-[#64748b]">
            v{__APP_VERSION__}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#475569] pt-2">
          <Loader2 className={`w-3.5 h-3.5 animate-spin ${dbReady ? 'text-[#5b9e4d]' : 'text-[#4495d4]'}`} />
          <span>{dbReady ? 'Ready' : 'Loading workspace...'}</span>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-[#94a3b8] pt-2 whitespace-nowrap">
          <span className="text-[#4495d4] font-semibold">Splash</span>
          <span>›</span>
          <span>Home</span>
          <span>›</span>
          <span>Order</span>
        </div>
      </div>
    </div>
  );
}
