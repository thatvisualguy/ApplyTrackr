const PALETTES = [
  { bg: 'bg-blue-50', text: 'text-blue-700' },
  { bg: 'bg-emerald-50', text: 'text-emerald-700' },
  { bg: 'bg-violet-50', text: 'text-violet-700' },
  { bg: 'bg-amber-50', text: 'text-amber-700' },
  { bg: 'bg-rose-50', text: 'text-rose-700' },
];

function hashName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

export function getCompanyStyle(name: string): { bg: string; text: string } {
  return PALETTES[hashName(name) % PALETTES.length];
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}

interface CompanyAvatarProps {
  name: string;
  logoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-7 h-7 text-[10px] rounded-lg',
  md: 'w-9 h-9 text-xs rounded-lg',
  lg: 'w-12 h-12 text-sm rounded-xl',
};

export default function CompanyAvatar({ name, logoUrl, size = 'md' }: CompanyAvatarProps) {
  const sizeClass = SIZE_CLASSES[size];

  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt={name}
        className={`${sizeClass} object-cover shrink-0 border border-zinc-200/40`}
      />
    );
  }

  const style = getCompanyStyle(name);
  return (
    <div
      className={`${sizeClass} ${style.bg} ${style.text} flex items-center justify-center font-bold shrink-0 border border-zinc-200/40`}
    >
      {getInitials(name)}
    </div>
  );
}
