import { UserRound } from "lucide-react";

interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClass = {
  sm: "size-10 text-sm",
  md: "size-12 text-base",
  lg: "size-14 text-lg",
} as const;

export const Avatar = ({
  name,
  avatarUrl,
  size = "md",
  className = "",
}: AvatarProps) => {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClass[size]} shrink-0 rounded-2xl object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] font-semibold text-[var(--accent)] ${sizeClass[size]} ${className}`}
    >
      {name.trim()[0]?.toUpperCase() ?? <UserRound size={18} />}
    </span>
  );
};
