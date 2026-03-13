import React, { useState } from 'react';
import { AvatarModal } from './AvatarModal';
import { getAvatarUrl } from '../../services/avatarService';

interface ClickableAvatarProps {
  profilePicture: string | null | undefined;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  clickable?: boolean;
}

const sizeClasses = {
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
};

export const ClickableAvatar: React.FC<ClickableAvatarProps> = ({
  profilePicture,
  name,
  size = 'md',
  className = '',
  clickable = true,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const avatarUrl = getAvatarUrl(profilePicture, name);

  const handleClick = () => {
    if (clickable) {
      setIsModalOpen(true);
    }
  };

  return (
    <>
      <div
        onClick={handleClick}
        className={`
          ${sizeClasses[size]}
          rounded-full overflow-hidden
          border border-white/10
          ${clickable ? 'cursor-pointer hover:border-brand-pink/50 transition-all hover:shadow-[0_0_15px_rgba(232,74,127,0.3)]' : ''}
          ${className}
        `}
      >
        <img
          src={avatarUrl}
          alt={`${name}'s avatar`}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>

      {clickable && (
        <AvatarModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          currentAvatar={avatarUrl} // Updated prop name
          name={name}
          isEditable={false} // View only mode for clickable avatar
        />
      )}
    </>
  );
};

export default ClickableAvatar;
