import Image from "next/image";

export function BrandLogo({
  src,
  name,
  sizes = "64px",
}: {
  src: string;
  name: string;
  sizes?: string;
}) {
  return (
    <Image
      className="brand-logo"
      src={src}
      alt={`${name} logo`}
      width={64}
      height={64}
      sizes={sizes}
      priority
      unoptimized={!src.startsWith("/")}
    />
  );
}
