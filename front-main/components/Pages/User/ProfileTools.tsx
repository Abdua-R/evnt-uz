import React, { useState, useRef } from 'react';
import {
  User,
  Settings,
  Bell,
  QrCode,
  Trophy,
  Activity,
  Ticket,
  Briefcase,
  LogOut,
  ChevronRight,
  Mail,
  FileText,
  GraduationCap,
  Monitor,
} from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { UniversityIcon } from '../../../public/UniversityIcon';
import { AvatarModal } from '../../UI/AvatarModal';
import { QRCodeModal } from '../../UI/QRCodeModal';
import { ImageCropModal } from '../../UI/ImageCropModal';
import avatarService, { AVATAR_CONFIG, validateAvatarFile, getAvatarUrl, createAvatarPreview } from '../../../services/avatarService';

interface ProfileToolsProps {
  onNavigate: (page: PageType, data?: any) => void;
}

export const ProfileTools: React.FC<ProfileToolsProps> = ({ onNavigate }) => {
  const { user, refreshUser, logout, isHost, isAdmin, isUniAdmin, isSuperAdmin } = useAuth();
  const canCreateEvents = isHost || isAdmin || isUniAdmin || isSuperAdmin;

  // Avatar state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [showCropModal, setShowCropModal] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);

  const handleLogout = () => {
    logout();
    onNavigate('allevents');
  };

  const menuItems = [
    { id: 'myprofile', label: 'Profile', icon: User, description: 'Personal details, bio, and interests', page: 'myprofile' as PageType },
    { id: 'myjobs', label: 'Jobs', icon: Briefcase, description: 'Your job applications and listings', page: 'myjobs' as PageType },
    ...(user?.university_name && ['student', 'unihost', 'professor'].includes(user?.user_type || '')
      ? [{ id: 'myuniversity', label: 'My University', icon: UniversityIcon, description: 'University info, events, and members', page: 'myuniversity' as PageType }]
      : []),
    { id: 'achievements', label: 'Achievements', icon: Trophy, description: 'Badges and speaking engagements', page: 'achievements' as PageType },
    { id: 'myengagement', label: 'Engagement', icon: Activity, description: 'Events you are attending or hosting', page: 'myevents' as PageType },
    { id: 'mytickets', label: 'Tickets', icon: Ticket, description: 'View your event tickets', page: 'mytickets' as PageType },
    { id: 'settings', label: 'Settings', icon: Settings, description: 'Password and interactions', page: 'settings' as PageType },
    { id: 'devices', label: 'Devices', icon: Monitor, description: 'Manage logged-in devices', page: 'devices' as PageType },
    { id: 'notifications', label: 'Notification Preferences', icon: Bell, description: 'Email and in-app alerts', page: 'notificationpreferences' as PageType },
    { id: 'student_affiliation', label: 'Student Affiliation', icon: GraduationCap, description: 'Verify university status', page: 'student_affiliation' as PageType },
    { id: 'contactus', label: 'Contact Us', icon: Mail, description: 'Get in touch with support', page: 'contactus' as PageType },
    { id: 'terms', label: 'Terms & Conditions', icon: FileText, description: 'Review our policies', page: 'terms' as PageType },
  ];

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateAvatarFile(file);
    if (!validation.valid) { setAvatarError(validation.error || 'Invalid file'); return; }
    setAvatarError('');
    try {
      const preview = await createAvatarPreview(file);
      setImageToCrop(preview);
      setShowCropModal(true);
    } catch (error) { setAvatarError('Failed to process image'); }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    setShowCropModal(false);
    setImageToCrop(null);
    setIsUploadingAvatar(true);
    try {
      const file = new File([croppedBlob], "avatar.jpg", { type: "image/jpeg" });
      await avatarService.uploadAvatar(file);
      await refreshUser();
    } catch (error) {
      setAvatarError('Failed to upload avatar');
      console.error(error);
    } finally { setIsUploadingAvatar(false); }
  };

  return (
    <div className="min-h-screen bg-transparent pt-5 md:pt-16 pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Profile Card */}
        <div className="mb-8 p-6 rounded-3xl bg-white border border-gray-100 shadow-sm flex flex-col md:flex-row items-center gap-2 md:gap-6">
          <div className="relative group">
            <div className="w-24 h-24 rounded-full p-1 bg-white border-2 border-gray-100">
              <div className="w-full h-full rounded-full bg-gray-50 overflow-hidden">
                <img
                  src={getAvatarUrl(user?.profile_picture, user?.name || 'User')}
                  alt={user?.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept={AVATAR_CONFIG.ACCEPTED_TYPES.join(',')}
              onChange={handleFileSelect}
            />
          </div>

          <div className="flex-1 min-w-0 md:pl-4 text-center md:text-left mt-0">
            <h2 className="text-2xl font-bold text-gray-900">{user?.name || 'User'}</h2>
            <p className="text-gray-500 font-medium">@{user?.username || 'username'}</p>
          </div>

          <div className="flex items-center gap-3">
            {!isUniAdmin && (
              <button
                onClick={() => setShowQRModal(true)}
                className="p-2 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                title="QR Code"
              >
                <QrCode size={20} />
              </button>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-50 text-gray-600 font-medium hover:bg-gray-100 hover:text-gray-900 transition-colors"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {menuItems.map((item) => {
            if (item.id === 'student_affiliation' && user?.user_type !== 'user') return null;
            if (item.id === 'achievements' && canCreateEvents) return null;
            if (isUniAdmin && ['myprofile', 'myjobs', 'notifications', 'myengagement', 'mytickets'].includes(item.id)) return null;

            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.page)}
                className={`group flex items-center gap-4 p-4 rounded-2xl bg-white border border-gray-100 hover:border-red-100 hover:bg-red-50 hover:shadow-sm transition-all text-left ${(['myengagement', 'mytickets', 'achievements', 'myuniversity'].includes(item.id)) ? 'md:hidden' : ''}`}
              >
                <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center flex-shrink-0 group-hover:bg-white group-hover:text-red-600 text-gray-500 transition-colors">
                  <item.icon size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 group-hover:text-red-900 transition-colors">{item.label}</h3>
                  <p className="text-sm text-gray-500 group-hover:text-red-700/70 transition-colors truncate">{item.description}</p>
                </div>
                <ChevronRight size={20} className="text-gray-300 group-hover:text-red-400 transition-colors" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Modals */}
      <AvatarModal
        isOpen={showAvatarModal}
        onClose={() => setShowAvatarModal(false)}
        currentAvatar={user?.profile_picture ? getAvatarUrl(user.profile_picture, user.name) : null}
        name={user?.name}
        isEditable={true}
        onUpload={() => { setShowAvatarModal(false); fileInputRef.current?.click(); }}
        onRemove={user?.profile_picture ? async () => {
          setIsUploadingAvatar(true);
          try {
            await avatarService.deleteAvatar();
            await refreshUser();
            setShowAvatarModal(false);
          } catch (error) { setAvatarError('Failed to remove avatar'); }
          finally { setIsUploadingAvatar(false); }
        } : undefined}
        isUploading={isUploadingAvatar}
        error={avatarError || null}
      />

      <ImageCropModal
        isOpen={showCropModal}
        onClose={() => setShowCropModal(false)}
        imageSrc={imageToCrop}
        onCropComplete={handleCropComplete}
      />

      <QRCodeModal
        isOpen={showQRModal}
        onClose={() => setShowQRModal(false)}
      />
    </div>
  );
};
