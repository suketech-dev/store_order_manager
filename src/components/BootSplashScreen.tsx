import { useEffect, useState } from 'react';

interface BootSplashScreenProps {
  dbReady: boolean;
  onComplete: () => void;
}

export function BootSplashScreen({ dbReady, onComplete }: BootSplashScreenProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!dbReady) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const fadeMs = reduced ? 100 : 1850;
    const doneMs = reduced ? 200 : 2250;
    const t1 = window.setTimeout(() => setFading(true), fadeMs);
    const t2 = window.setTimeout(() => onComplete(), doneMs);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [dbReady, onComplete]);

  return (
    <div
      role="img"
      aria-label="OrderDesk"
      className="fixed inset-0 z-[999] grid place-content-center justify-items-center gap-7 bg-[#de5833] select-none transition-opacity duration-400"
      style={{ opacity: fading ? 0 : 1 }}
    >
      <style>{`
        @keyframes odPop { from { opacity: 0; transform: scale(.6); } }
        @keyframes odDraw { to { stroke-dashoffset: 0; } }
        @keyframes odUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        .od-mark { width: 140px; overflow: visible; animation: odPop .6s cubic-bezier(.2,1.4,.4,1) both; }
        .od-cut { stroke-dasharray: 480; stroke-dashoffset: 480; animation: odDraw .55s .45s cubic-bezier(.6,0,.2,1) forwards; }
        .od-name { width: min(64vw, 260px); overflow: visible; }
        .od-name g g { opacity: 0; animation: odUp .45s ease-out forwards; }
        @media (prefers-reduced-motion: reduce) {
          .od-mark, .od-cut, .od-name g g { animation: none; opacity: 1; stroke-dashoffset: 0; }
        }
      `}</style>
      <svg className="od-mark" viewBox="132 108 272 296">
        <path fill="#ffffff" d="M132 108H254C344 108 404 171 404 256S344 404 254 404H132Z" />
        <path className="od-cut" d="M96 250L220 350L440 120" fill="none" stroke="#de5833" strokeWidth="46" />
      </svg>
      <svg className="od-name" viewBox="18 22 404 52">
        <g fill="#ffffff">
          <g style={{ animationDelay: '0.85s' }}><path transform="translate(20.0 70) scale(0.062 -0.062)" d="M419 -16Q339 -16 270.5 12.5Q202 41 151.5 92.5Q101 144 73.0 212.0Q45 280 45 358Q45 436 73.0 504.0Q101 572 151.5 623.5Q202 675 270.5 703.5Q339 732 419 732Q499 732 567.0 703.5Q635 675 686.0 623.5Q737 572 765.0 504.0Q793 436 793 358Q793 280 765.0 212.0Q737 144 686.0 92.5Q635 41 567.0 12.5Q499 -16 419 -16ZM419 112Q486 112 540.0 143.0Q594 174 626.0 229.5Q658 285 658 358Q658 432 626.0 487.0Q594 542 540.0 573.0Q486 604 419 604Q353 604 299.0 573.0Q245 542 213.0 487.0Q181 432 181 358Q181 285 213.0 229.5Q245 174 299.0 143.0Q353 112 419 112Z" /></g>
          <g style={{ animationDelay: '0.90s' }}><path transform="translate(75.2 70) scale(0.062 -0.062)" d="M81 0V716H342Q414 716 467.5 687.0Q521 658 551.0 607.0Q581 556 581 490Q581 441 560.5 400.5Q540 360 504.5 330.5Q469 301 421.5 285.0Q374 269 320 269H156V393H341Q372 393 395.0 406.0Q418 419 431.5 441.5Q445 464 445 492Q445 518 433.5 540.5Q422 563 399.0 577.0Q376 591 343 591H216V0ZM239 325H397L619 8V0H464Z" /></g>
          <g style={{ animationDelay: '0.95s' }}><path transform="translate(118.2 70) scale(0.062 -0.062)" d="M81 0V716H323Q437 716 519.5 670.5Q602 625 646.5 544.5Q691 464 691 358Q691 252 646.5 171.0Q602 90 519.5 45.0Q437 0 323 0ZM216 128H317Q396 128 449.0 156.5Q502 185 528.5 237.0Q555 289 555 358Q555 428 528.5 479.5Q502 531 449.0 559.5Q396 588 317 588H216Z" /></g>
          <g style={{ animationDelay: '1.00s' }}><path transform="translate(167.1 70) scale(0.062 -0.062)" d="M81 0V716H535V588H216V128H535V0ZM156 294V422H503V294Z" /></g>
          <g style={{ animationDelay: '1.05s' }}><path transform="translate(206.7 70) scale(0.062 -0.062)" d="M81 0V716H342Q414 716 467.5 687.0Q521 658 551.0 607.0Q581 556 581 490Q581 441 560.5 400.5Q540 360 504.5 330.5Q469 301 421.5 285.0Q374 269 320 269H156V393H341Q372 393 395.0 406.0Q418 419 431.5 441.5Q445 464 445 492Q445 518 433.5 540.5Q422 563 399.0 577.0Q376 591 343 591H216V0ZM239 325H397L619 8V0H464Z" /></g>
          <g style={{ animationDelay: '1.10s' }}><path transform="translate(249.6 70) scale(0.062 -0.062)" d="M81 0V716H323Q437 716 519.5 670.5Q602 625 646.5 544.5Q691 464 691 358Q691 252 646.5 171.0Q602 90 519.5 45.0Q437 0 323 0ZM216 128H317Q396 128 449.0 156.5Q502 185 528.5 237.0Q555 289 555 358Q555 428 528.5 479.5Q502 531 449.0 559.5Q396 588 317 588H216Z" /></g>
          <g style={{ animationDelay: '1.15s' }}><path transform="translate(298.5 70) scale(0.062 -0.062)" d="M81 0V716H535V588H216V128H535V0ZM156 294V422H503V294Z" /></g>
          <g style={{ animationDelay: '1.20s' }}><path transform="translate(338.2 70) scale(0.062 -0.062)" d="M297 -16Q236 -16 182.5 7.0Q129 30 89.5 75.5Q50 121 30 187L157 237Q171 184 206.0 148.0Q241 112 298 112Q326 112 351.0 121.5Q376 131 391.5 150.0Q407 169 407 197Q407 224 394.0 243.5Q381 263 350.5 280.5Q320 298 268 317L224 333Q195 344 165.5 360.5Q136 377 111.5 401.5Q87 426 72.0 458.0Q57 490 57 531Q57 587 86.0 632.5Q115 678 167.0 705.0Q219 732 288 732Q360 732 407.0 707.5Q454 683 480.5 648.0Q507 613 518 580L399 530Q393 550 379.0 568.0Q365 586 343.0 597.0Q321 608 290 608Q261 608 238.0 598.5Q215 589 202.0 572.5Q189 556 189 534Q189 502 216.5 479.0Q244 456 305 436L350 421Q388 408 422.5 390.5Q457 373 484.0 347.0Q511 321 526.5 285.0Q542 249 542 199Q542 144 520.0 103.0Q498 62 462.0 36.0Q426 10 382.5 -3.0Q339 -16 297 -16Z" /></g>
          <g style={{ animationDelay: '1.25s' }}><path transform="translate(377.5 70) scale(0.062 -0.062)" d="M81 0V716H216V293V0ZM511 0 263 353 356 460 676 8V0ZM151 132 153 320 486 716H649V708Z" /></g>
        </g>
      </svg>
    </div>
  );
}
