import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
    Edit2,
    X,
    Check,
    Camera,
    ChevronRight,
    MapPin,
    Building2,
    GraduationCap,
    Loader2,
    ArrowLeft,
    User,
    Briefcase,
    Globe,
    Award
} from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { WorkExperienceSection } from '../../UI/WorkExperienceSection';
import { AvatarModal } from '../../UI/AvatarModal';
import { ImageCropModal } from '../../UI/ImageCropModal';
import avatarService, { AVATAR_CONFIG, validateAvatarFile, getAvatarUrl, createAvatarPreview } from '../../../services/avatarService';
import { InterestsSelect } from '../../UI/InterestsSelect';
import userService from '../../../services/userService';
import { LocationAutocomplete } from '../../UI/LocationAutocomplete';

interface ProfilePageProps {
    onNavigate: (page: PageType, data?: any) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ onNavigate }) => {
    const { user, refreshUser } = useAuth();

    // Check if user is an organization
    const isOrganization = user?.user_type === 'host' || user?.user_type === 'unihost' || user?.user_type === 'recruiter';

    // State initialization
    const [formData, setFormData] = useState({
        firstName: user?.firstName || user?.name?.split(' ')[0] || '',
        lastName: user?.lastName || user?.name?.split(' ').slice(1).join(' ') || '',
        username: user?.username || '',
        email: user?.email || '',
        bio: user?.bio || '',
        location: user?.location || '',
        website: user?.website || '',
        interests: user?.interests || [],
        university: user?.university || '',
        major: user?.major || '',
        student_id: user?.student_id || '',
        // For regular users
        company: user?.company || '',
        position: user?.position || '',
        experience_years: user?.experience_years || 0,
        skills: user?.skills || [],
        // For organizations (host, unihost, recruiter)
        company_name: user?.company_name || '',
        company_description: user?.company_description || '',
    });

    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState('');

    // Avatar state
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [showAvatarModal, setShowAvatarModal] = useState(false);
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
    const [avatarError, setAvatarError] = useState('');
    const [showCropModal, setShowCropModal] = useState(false);
    const [imageToCrop, setImageToCrop] = useState<string | null>(null);

    // Handlers
    const handleInputChange = (field: string, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = async () => {
        setIsSaving(true);
        setSaveError('');
        try {
            const updatedData = {
                ...formData,
                name: `${formData.firstName} ${formData.lastName}`.trim()
            };
            await userService.updateProfile(updatedData);
            const refreshedUser = await refreshUser();
            // Re-sync formData from the refreshed user so UI reflects saved values
            if (refreshedUser) {
                setFormData(prev => ({
                    ...prev,
                    firstName: refreshedUser.firstName || refreshedUser.name?.split(' ')[0] || '',
                    lastName: refreshedUser.lastName || refreshedUser.name?.split(' ').slice(1).join(' ') || '',
                    bio: refreshedUser.bio || prev.bio,
                    skills: refreshedUser.skills || prev.skills,
                    interests: refreshedUser.interests || prev.interests,
                }));
            }
            setIsEditing(false);
        } catch (error: any) {
            console.error('Failed to update profile:', error);
            const msg = error.message;
            if (typeof msg === 'string') {
                setSaveError(msg);
            } else if (Array.isArray(msg)) {
                setSaveError(msg.map((e: any) => e.msg || String(e)).join('; '));
            } else {
                setSaveError('Failed to save changes. Please try again.');
            }
        } finally {
            setIsSaving(false);
        }
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const validation = validateAvatarFile(file);
        if (!validation.valid) {
            setAvatarError(validation.error || 'Invalid file');
            return;
        }
        setAvatarError('');

        try {
            const preview = await createAvatarPreview(file);
            setImageToCrop(preview);
            setShowCropModal(true);
        } catch (error) {
            setAvatarError('Failed to process image');
        }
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
        } finally {
            setIsUploadingAvatar(false);
        }
    };

    const handleAvatarUploadFromModal = () => {
        setShowAvatarModal(false);
        fileInputRef.current?.click();
    };

    const handleAvatarRemove = async () => {
        setIsUploadingAvatar(true);
        try {
            await avatarService.deleteAvatar();
            await refreshUser();
            setShowAvatarModal(false);
        } catch (error) {
            setAvatarError('Failed to remove avatar');
        } finally {
            setIsUploadingAvatar(false);
        }
    };

    return (
        <div className="min-h-screen pt-5 md:pt-16 pb-12">
            <div className="max-w-[1500px] mx-auto px-6">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-px bg-[#FF0000]"></div>
                        <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
                            Personal Information
                        </span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
                        Profile
                    </h1>
                    <p className="text-gray-500 text-base font-medium max-w-xl">
                        Manage your personal details and public profile
                    </p>
                </div>

                {/* Single Block Content */}
                <div className="bg-white rounded-3xl p-8 md:p-12 border border-gray-100 shadow-xl shadow-gray-200/40 relative w-full">
                    {/* Edit Actions - Top Right */}
                    <div className="absolute top-6 right-6 md:top-10 md:right-10 flex gap-2 z-10">
                        {!isEditing ? (
                            <button
                                onClick={() => setIsEditing(true)}
                                className="w-10 h-10 rounded-full bg-gray-50 text-gray-600 flex items-center justify-center hover:bg-gray-100 transition-all border border-gray-100"
                                title="Edit Profile"
                            >
                                <Edit2 size={18} />
                            </button>
                        ) : (
                            <>
                                <button
                                    onClick={() => setIsEditing(false)}
                                    className="w-10 h-10 rounded-full bg-gray-50 text-gray-600 flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-all border border-gray-100"
                                    title="Cancel"
                                >
                                    <X size={18} />
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="w-10 h-10 rounded-full bg-[#FF0000] text-white flex items-center justify-center hover:bg-red-700 transition-all shadow-lg shadow-red-500/20 disabled:opacity-70"
                                    title="Save Changes"
                                >
                                    {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                                </button>
                            </>
                        )}
                    </div>

                    {saveError && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm mb-4">
                            {saveError}
                        </div>
                    )}

                    {/* Form Fields Stacked */}
                    <div className="space-y-12">
                        {isOrganization ? (
                            /* Organization Layout */
                            <>
                                {/* Organization Info - Avatar Left, Name Right (centered on mobile) */}
                                <section>
                                    <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                                        <div className="p-2 rounded-lg bg-red-50 text-[#FF0000]">
                                            <Building2 size={20} />
                                        </div>
                                        Organization Information
                                    </h3>
                                    <div className="flex flex-col md:flex-row gap-8 items-center md:items-start mb-8">
                                        {/* Avatar Section - Left (centered on mobile) */}
                                        <div className="flex-shrink-0">
                                            <div className="relative group">
                                                <div
                                                    className={`w-40 h-40 rounded-full p-1.5 bg-white border-2 border-gray-100 shadow-sm ${!isEditing ? 'cursor-pointer hover:border-red-100 hover:shadow-md transition-all' : ''}`}
                                                    onClick={() => !isEditing && setShowAvatarModal(true)}
                                                >
                                                    <div className="w-full h-full rounded-full bg-gray-50 overflow-hidden relative">
                                                        <img
                                                            src={getAvatarUrl(user?.profile_picture, user?.name || 'User')}
                                                            alt={user?.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                        {isEditing && (
                                                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer" onClick={(e) => { e.stopPropagation(); setShowAvatarModal(true); }}>
                                                                <Camera className="text-white" size={32} />
                                                            </div>
                                                        )}
                                                        {!isEditing && (
                                                            <div className="absolute inset-0 bg-black/0 hover:bg-white/10 transition-colors flex items-center justify-center pointer-events-none">
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="absolute bottom-2 right-2 w-10 h-10 rounded-full bg-[#FF0000] text-white flex items-center justify-center shadow-lg hover:bg-red-700 transition-all transform hover:scale-105"
                                                >
                                                    {isUploadingAvatar ? (
                                                        <Loader2 size={18} className="animate-spin" />
                                                    ) : (
                                                        <Camera size={18} />
                                                    )}
                                                </button>
                                                <input
                                                    type="file"
                                                    ref={fileInputRef}
                                                    onChange={handleFileSelect}
                                                    className="hidden"
                                                    accept="image/*"
                                                />
                                            </div>
                                        </div>

                                        {/* Organization Name - Right */}
                                        <div className="w-full flex-1">
                                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Organization Name</label>
                                            <div className="relative">
                                                <Building2 className="absolute left-4 top-3.5 text-gray-400" size={18} />
                                                <input
                                                    type="text"
                                                    value={formData.company_name}
                                                    onChange={(e) => handleInputChange('company_name', e.target.value)}
                                                    disabled={!isEditing}
                                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-11 pr-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                                                    placeholder={user?.user_type === 'unihost' ? 'Club or Organization Name' : 'Company or Organization Name'}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Organization Description - Below */}
                                    <div className="mb-6">
                                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Organization Description</label>
                                        <textarea
                                            value={formData.company_description}
                                            onChange={(e) => handleInputChange('company_description', e.target.value)}
                                            disabled={!isEditing}
                                            rows={4}
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] disabled:opacity-60 disabled:cursor-not-allowed resize-none transition-all"
                                            placeholder="Tell others about your organization..."
                                        />
                                    </div>

                                    {/* Settings Notice - immediately after description */}
                                    <p className="text-sm text-gray-500">
                                        To change your username, email, password, or delete your account, go to{' '}
                                        <button onClick={() => onNavigate('settings')} className="text-[#FF0000] hover:underline font-medium">Settings</button>.
                                    </p>
                                </section>

                                <div className="w-full h-px bg-gray-300"></div>
                            </>
                        ) : (
                            /* Regular User Layout */
                            <>
                                {/* Basic Info with Avatar on Left */}
                                <section>
                                    <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                                        <div className="p-2 rounded-lg bg-red-50 text-[#FF0000]">
                                            <User size={20} />
                                        </div>
                                        Basic Information
                                    </h3>
                                    <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
                                        {/* Avatar Section - Left (centered on mobile) */}
                                        <div className="flex-shrink-0">
                                            <div className="relative group">
                                                <div
                                                    className={`w-40 h-40 rounded-full p-1.5 bg-white border-2 border-gray-100 shadow-sm ${!isEditing ? 'cursor-pointer hover:border-red-100 hover:shadow-md transition-all' : ''}`}
                                                    onClick={() => !isEditing && setShowAvatarModal(true)}
                                                >
                                                    <div className="w-full h-full rounded-full bg-gray-50 overflow-hidden relative">
                                                        <img
                                                            src={getAvatarUrl(user?.profile_picture, user?.name || 'User')}
                                                            alt={user?.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                        {isEditing && (
                                                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer" onClick={(e) => { e.stopPropagation(); setShowAvatarModal(true); }}>
                                                                <Camera className="text-white" size={32} />
                                                            </div>
                                                        )}
                                                        {!isEditing && (
                                                            <div className="absolute inset-0 bg-black/0 hover:bg-white/10 transition-colors flex items-center justify-center pointer-events-none">
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="absolute bottom-2 right-2 w-10 h-10 rounded-full bg-[#FF0000] text-white flex items-center justify-center shadow-lg hover:bg-red-700 transition-all transform hover:scale-105"
                                                >
                                                    {isUploadingAvatar ? (
                                                        <Loader2 size={18} className="animate-spin" />
                                                    ) : (
                                                        <Camera size={18} />
                                                    )}
                                                </button>
                                                <input
                                                    type="file"
                                                    ref={fileInputRef}
                                                    onChange={handleFileSelect}
                                                    className="hidden"
                                                    accept="image/*"
                                                />
                                            </div>
                                        </div>

                                        {/* Basic Info Fields - Right (stacked vertically) */}
                                        <div className="flex-1 w-full flex flex-col gap-6">
                                            <div>
                                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">First Name</label>
                                                <input
                                                    type="text"
                                                    value={formData.firstName}
                                                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                                                    disabled={!isEditing}
                                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Last Name</label>
                                                <input
                                                    type="text"
                                                    value={formData.lastName}
                                                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                                                    disabled={!isEditing}
                                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                                                />
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500">
                                                    To change your username, email, password, or delete your account, go to{' '}
                                                    <button onClick={() => onNavigate('settings')} className="text-[#FF0000] hover:underline font-medium">Settings</button>.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                <div className="w-full h-px bg-gray-300"></div>

                                {/* About Me Section */}
                                <section>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">About Me</label>
                                    <textarea
                                        value={formData.bio}
                                        onChange={(e) => handleInputChange('bio', e.target.value)}
                                        disabled={!isEditing}
                                        rows={4}
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] disabled:opacity-60 disabled:cursor-not-allowed resize-none transition-all"
                                    />
                                </section>

                                <div className="w-full h-px bg-gray-300"></div>
                            </>
                        )}

                        {/* Contact Info */}
                        <section>
                            <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-red-50 text-[#FF0000]">
                                    <MapPin size={20} />
                                </div>
                                Location & Contact
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Location</label>
                                    <LocationAutocomplete
                                        value={formData.location}
                                        onChange={(val) => handleInputChange('location', val)}
                                        disabled={!isEditing}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Website</label>
                                    <div className="relative">
                                        <Globe className="absolute left-4 top-3.5 text-gray-400" size={18} />
                                        <input
                                            type="url"
                                            value={formData.website}
                                            onChange={(e) => handleInputChange('website', e.target.value)}
                                            disabled={!isEditing}
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-11 pr-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                                            placeholder="https://..."
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        {!isOrganization && (
                            <>
                                <div className="w-full h-px bg-gray-300"></div>

                                {/* Professional Info */}
                                <section>
                            <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-red-50 text-[#FF0000]">
                                    {isOrganization ? <Building2 size={20} /> : <Briefcase size={20} />}
                                </div>
                                {isOrganization ? 'Organization Info' : 'Professional Info'}
                            </h3>
                            {isOrganization ? (
                                // Organization fields (host, unihost, recruiter)
                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Organization Name</label>
                                        <div className="relative">
                                            <Building2 className="absolute left-4 top-3.5 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                value={formData.company_name}
                                                onChange={(e) => handleInputChange('company_name', e.target.value)}
                                                disabled={!isEditing}
                                                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-11 pr-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                                                placeholder={user?.user_type === 'unihost' ? 'Club or Organization Name' : 'Company or Organization Name'}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Organization Description</label>
                                        <textarea
                                            value={formData.company_description}
                                            onChange={(e) => handleInputChange('company_description', e.target.value)}
                                            disabled={!isEditing}
                                            rows={4}
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] disabled:opacity-60 disabled:cursor-not-allowed resize-none transition-all"
                                            placeholder="Tell others about your organization..."
                                        />
                                    </div>
                                </div>
                            ) : (
                                // Regular user fields
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Role</label>
                                        <input
                                            type="text"
                                            value={formData.position}
                                            onChange={(e) => handleInputChange('position', e.target.value)}
                                            disabled={!isEditing}
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Company / Organization</label>
                                        <div className="relative">
                                            <Building2 className="absolute left-4 top-3.5 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                value={formData.company}
                                                onChange={(e) => handleInputChange('company', e.target.value)}
                                                disabled={!isEditing}
                                                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-11 pr-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </section>

                        <div className="w-full h-px bg-gray-300"></div>

                        {/* Skills & Interests */}
                        <section>
                            <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-red-50 text-[#FF0000]">
                                    <Award size={20} />
                                </div>
                                Skills & Interests
                            </h3>
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Interests</label>
                                    <InterestsSelect
                                        value={formData.interests}
                                        onChange={(val) => handleInputChange('interests', val)}
                                        disabled={!isEditing}
                                    />
                                </div>
                            </div>
                        </section>

                        <div className="w-full h-px bg-gray-300"></div>

                        {/* Work Experience */}
                        <section>
                            <WorkExperienceSection
                                isOwnProfile={true}
                                isEditing={isEditing}
                                userId={user?.id?.toString()}
                            />
                        </section>
                            </>
                        )}
                    </div>
                </div>
                {/* Modals */}
                <AnimatePresence>
                    {showAvatarModal && (
                        <AvatarModal
                            isOpen={showAvatarModal}
                            onClose={() => setShowAvatarModal(false)}
                            currentAvatar={user?.profile_picture ? getAvatarUrl(user.profile_picture, user?.name || 'User') : null}
                            name={user?.name}
                            isEditable={true}
                            onUpload={handleAvatarUploadFromModal}
                            onRemove={user?.profile_picture ? handleAvatarRemove : undefined}
                            isUploading={isUploadingAvatar}
                            error={avatarError || null}
                        />
                    )}
                    {showCropModal && imageToCrop && (
                        <ImageCropModal
                            isOpen={showCropModal}
                            onClose={() => setShowCropModal(false)}
                            imageSrc={imageToCrop}
                            onCropComplete={handleCropComplete}
                        />
                    )}
                </AnimatePresence>
            </div>
        </div >
    );
};
