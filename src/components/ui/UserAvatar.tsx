"use client";

import React from 'react';
import { clsx } from 'clsx';

interface UserAvatarProps {
  name?: string;
  initials?: string;
  avatarBg?: string;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name = 'User',
  initials = 'U',
  avatarBg = 'bg-slate-100 text-slate-700',
  avatarUrl,
  size = 'sm',
  className,
}) => {
  const sizeClass = SIZE_CLASSES[size];

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={clsx(
          'rounded-full object-cover shrink-0 border border-black/5 dark:border-white/10',
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <div
      className={clsx(
        'rounded-full flex items-center justify-center font-bold shrink-0 select-none',
        sizeClass,
        avatarBg,
        className
      )}
    >
      {initials}
    </div>
  );
};
