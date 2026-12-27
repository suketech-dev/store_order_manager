interface BrandWordmarkProps {
  dark?: boolean;
}

export function BrandWordmark(_props: BrandWordmarkProps) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}logo/od-lockup-dark.svg`}
      alt="ORDERDESK"
      className="h-[34px] w-auto block shrink-0 select-none"
      draggable={false}
    />
  );
}
