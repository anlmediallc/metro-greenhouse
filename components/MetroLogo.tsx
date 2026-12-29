import Image from 'next/image';

export default function MetroLogo({
  variant = 'compact',
  className,
  priority = false,
}: {
  variant?: 'full' | 'compact';
  className?: string;
  priority?: boolean;
}) {
  const full = variant === 'full';

  return (
    <Image
      src={full ? '/metro-greenhouse-wordmark.svg' : '/metro-greenhouse-compact.svg'}
      alt={full ? 'Metro Greenhouse Cannabis Dispensary' : 'Metro Greenhouse'}
      width={760}
      height={full ? 165 : 88}
      priority={priority}
      className={className}
    />
  );
}
