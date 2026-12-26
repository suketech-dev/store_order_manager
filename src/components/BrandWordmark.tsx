interface BrandWordmarkProps {
  dark?: boolean;
  className?: string;
}

export function BrandWordmark({ dark = false, className = '' }: BrandWordmarkProps) {
  return (
    <span
      className={`inline-flex items-center font-sans text-[16px] font-extrabold lowercase tracking-[-0.03em] leading-none select-none ${
        dark ? 'text-[#f1f5f9]' : 'text-[#050a30]'
      } ${className}`}
    >
      orderdesk
    </span>
  );
}
