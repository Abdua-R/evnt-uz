import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Shield, Eye, EyeOff, Loader2, KeyRound, UserX, X, AtSign, Mail, CheckCircle2, XCircle, Clock, AlertTriangle, Trash2, ChevronRight, GraduationCap, Unlink } from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import userService from '../../../services/userService';
import authService from '../../../services/authService';
import { Button } from '../../UI/Button';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../UI/Toast';

interface SettingsPageProps {
    onNavigate: (page: PageType, data?: any) => void;
}

const COOLDOWN_DAYS = 20;

function getCooldownRemaining(changedAt?: string): { active: boolean; days: number; hours: number } {
    if (!changedAt) return { active: false, days: 0, hours: 0 };
    const changed = new Date(changedAt).getTime();
    const now = Date.now();
    const cooldownEnd = changed + COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
    const remaining = cooldownEnd - now;
    if (remaining <= 0) return { active: false, days: 0, hours: 0 };
    const days = Math.floor(remaining / (24 * 60 * 60 * 1000));
    const hours = Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    return { active: true, days, hours };
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigate }) => {
    const { user, refreshUser, logout, isUniAdmin } = useAuth();
    const { toasts, success, error, removeToast } = useToast();
    const [activeTab, setActiveTab] = useState<'username' | 'email' | 'password' | 'blocked' | 'university' | 'deleteaccount'>(isUniAdmin ? 'password' : 'username');
    const [isDisconnecting, setIsDisconnecting] = useState(false);
    const [showDisconnectConfirm, setShowDisconnectConfirm] = useState(false);

    // ─── Username Change State ───
    const [newUsername, setNewUsername] = useState('');
    const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
    const [usernameMessage, setUsernameMessage] = useState('');
    const [isSubmittingUsername, setIsSubmittingUsername] = useState(false);
    const [showUsernameConfirm, setShowUsernameConfirm] = useState(false);
    const usernameCheckTimeout = useRef<NodeJS.Timeout | null>(null);

    // ─── Email Change State ───
    const [newEmail, setNewEmail] = useState('');
    const [emailStatus, setEmailStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
    const [emailMessage, setEmailMessage] = useState('');
    const [isSubmittingEmail, setIsSubmittingEmail] = useState(false);
    const [showEmailConfirm, setShowEmailConfirm] = useState(false);
    const [emailVerificationStep, setEmailVerificationStep] = useState(false);
    const [verificationCode, setVerificationCode] = useState(['', '', '', '', '', '']);
    const [verifyingCode, setVerifyingCode] = useState(false);
    const [codeError, setCodeError] = useState('');
    const codeInputRefs = useRef<(HTMLInputElement | null)[]>([]);
    const emailCheckTimeout = useRef<NodeJS.Timeout | null>(null);

    // ─── Password State ───
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [passwordValidation, setPasswordValidation] = useState({
        length: false,
        uppercase: false,
        lowercase: false,
        digit: false,
        symbol: false,
    });
    const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);

    // ─── Blocked Users State ───
    const [blockedUsers, setBlockedUsers] = useState<any[]>([]);
    const [isLoadingBlocked, setIsLoadingBlocked] = useState(false);
    const [isBlocking, setIsBlocking] = useState(false);

    // ─── Delete Account State ───
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteStep, setDeleteStep] = useState<'warning' | 'code'>('warning');
    const [isSendingDeleteCode, setIsSendingDeleteCode] = useState(false);
    const [deleteCode, setDeleteCode] = useState(['', '', '', '', '', '']);
    const [isDeletingAccount, setIsDeletingAccount] = useState(false);
    const [deleteCodeError, setDeleteCodeError] = useState('');
    const deleteCodeRefs = useRef<(HTMLInputElement | null)[]>([]);

    // ─── Resend Cooldown Timers ───
    const [emailResendCooldown, setEmailResendCooldown] = useState(0);
    const [deleteResendCooldown, setDeleteResendCooldown] = useState(0);

    // ─── Cooldowns ───
    const usernameCooldown = getCooldownRemaining(user?.username_changed_at);
    const emailCooldown = getCooldownRemaining(user?.email_changed_at);

    // ─── Lock body scroll when modal is open ───
    useEffect(() => {
        if (showUsernameConfirm || showEmailConfirm || showDeleteConfirm) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [showUsernameConfirm, showEmailConfirm, showDeleteConfirm]);

    // ─── Password Validation ───
    useEffect(() => {
        const pwd = passwordData.newPassword;
        setPasswordValidation({
            length: pwd.length >= 8,
            uppercase: /[A-Z]/.test(pwd),
            lowercase: /[a-z]/.test(pwd),
            digit: /\d/.test(pwd),
            symbol: /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?/]/.test(pwd),
        });
    }, [passwordData.newPassword]);

    // ─── Resend cooldown timers ───
    useEffect(() => {
        if (emailResendCooldown <= 0) return;
        const timer = setInterval(() => {
            setEmailResendCooldown(prev => {
                if (prev <= 1) { clearInterval(timer); return 0; }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [emailResendCooldown]);

    useEffect(() => {
        if (deleteResendCooldown <= 0) return;
        const timer = setInterval(() => {
            setDeleteResendCooldown(prev => {
                if (prev <= 1) { clearInterval(timer); return 0; }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [deleteResendCooldown]);

    // ─── Load Blocked Users ───
    useEffect(() => {
        if (activeTab === 'blocked') {
            loadBlockedUsers();
        }
    }, [activeTab]);

    const loadBlockedUsers = async () => {
        setIsLoadingBlocked(true);
        try {
            const response = await userService.getBlockedUsers();
            setBlockedUsers(response.data || []);
        } catch (err) {
            console.error('Failed to load blocked users:', err);
            error('Failed to load blocked users');
        } finally {
            setIsLoadingBlocked(false);
        }
    };

    const handleUnblockUser = async (targetUserId: string) => {
        if (isBlocking) return;
        setIsBlocking(true);
        try {
            await userService.unblockUser(targetUserId);
            success('User unblocked successfully');
            await loadBlockedUsers();
        } catch (err: any) {
            console.error('Failed to unblock user:', err);
            error(err.message || 'Failed to unblock user');
        } finally {
            setIsBlocking(false);
        }
    };

    // ─── Username Validation ───
    const checkUsername = useCallback(async (username: string) => {
        if (username.length < 5) { setUsernameStatus('invalid'); setUsernameMessage('Username must be at least 5 characters'); return; }
        if (username[0].match(/[0-9]/)) { setUsernameStatus('invalid'); setUsernameMessage('Username cannot start with a digit'); return; }
        if (!username.match(/^[a-zA-Z0-9_-]+$/)) { setUsernameStatus('invalid'); setUsernameMessage('Only letters, numbers, underscores, and hyphens'); return; }
        if (username.toLowerCase().includes('admin')) { setUsernameStatus('invalid'); setUsernameMessage('Username cannot contain "admin"'); return; }
        if (username.toLowerCase() === user?.username?.toLowerCase()) { setUsernameStatus('invalid'); setUsernameMessage('This is your current username'); return; }

        setUsernameStatus('checking');
        setUsernameMessage('Checking availability...');
        try {
            const result = await authService.checkUsernameAvailability(username);
            setUsernameStatus(result.available ? 'available' : 'taken');
            setUsernameMessage(result.message);
        } catch {
            setUsernameStatus('invalid');
            setUsernameMessage('Error checking username');
        }
    }, [user?.username]);

    const handleUsernameInputChange = (value: string) => {
        setNewUsername(value);
        setUsernameStatus('idle');
        setUsernameMessage('');
        if (usernameCheckTimeout.current) clearTimeout(usernameCheckTimeout.current);
        if (value.trim()) {
            usernameCheckTimeout.current = setTimeout(() => checkUsername(value.trim()), 500);
        }
    };

    const handleUsernameSubmit = async () => {
        setShowUsernameConfirm(false);
        setIsSubmittingUsername(true);
        try {
            await userService.changeUsername(newUsername.trim());
            await refreshUser();
            setNewUsername('');
            setUsernameStatus('idle');
            setUsernameMessage('');
            success('Username changed successfully!');
        } catch (err: any) {
            error(err.message || 'Failed to change username');
        } finally {
            setIsSubmittingUsername(false);
        }
    };

    // ─── Email Validation ───
    const checkEmail = useCallback(async (email: string) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) { setEmailStatus('invalid'); setEmailMessage('Please enter a valid email address'); return; }
        if (email.toLowerCase() === user?.email?.toLowerCase()) { setEmailStatus('invalid'); setEmailMessage('This is your current email'); return; }

        setEmailStatus('checking');
        setEmailMessage('Checking availability...');
        try {
            const result = await authService.checkEmailAvailability(email);
            setEmailStatus(result.available ? 'available' : 'taken');
            setEmailMessage(result.available ? 'Email is available' : result.message);
        } catch {
            setEmailStatus('invalid');
            setEmailMessage('Error checking email');
        }
    }, [user?.email]);

    const handleEmailInputChange = (value: string) => {
        setNewEmail(value);
        setEmailStatus('idle');
        setEmailMessage('');
        if (emailCheckTimeout.current) clearTimeout(emailCheckTimeout.current);
        if (value.trim()) {
            emailCheckTimeout.current = setTimeout(() => checkEmail(value.trim()), 500);
        }
    };

    const handleEmailSubmit = async () => {
        setShowEmailConfirm(false);
        setIsSubmittingEmail(true);
        try {
            await userService.initiateEmailChange(newEmail.trim());
            setEmailVerificationStep(true);
            setEmailResendCooldown(60);
            success('Verification code sent to your new email!');
        } catch (err: any) {
            error(err.message || 'Failed to initiate email change');
        } finally {
            setIsSubmittingEmail(false);
        }
    };

    const handleResendEmailCode = async () => {
        try {
            await userService.initiateEmailChange(newEmail.trim());
            setEmailResendCooldown(60);
            success('New code sent! Check your email.');
        } catch (err: any) {
            error(err.message || 'Failed to resend code');
        }
    };

    // ─── Verification Code Handlers ───
    const handleCodeChange = (index: number, value: string) => {
        if (value.length > 1) {
            const digits = value.replace(/\D/g, '').slice(0, 6).split('');
            const newCode = [...verificationCode];
            digits.forEach((digit, i) => { if (index + i < 6) newCode[index + i] = digit; });
            setVerificationCode(newCode);
            codeInputRefs.current[Math.min(index + digits.length, 5)]?.focus();
        } else if (/^\d$/.test(value) || value === '') {
            const newCode = [...verificationCode];
            newCode[index] = value;
            setVerificationCode(newCode);
            if (value && index < 5) codeInputRefs.current[index + 1]?.focus();
        }
        setCodeError('');
    };

    const handleCodeKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === 'Backspace' && !verificationCode[index] && index > 0) {
            codeInputRefs.current[index - 1]?.focus();
        }
    };

    const handleVerifyEmailCode = async () => {
        const code = verificationCode.join('');
        if (code.length !== 6) { setCodeError('Please enter all 6 digits'); return; }
        setVerifyingCode(true);
        setCodeError('');
        try {
            await userService.verifyEmailChange(code);
            await refreshUser();
            setNewEmail('');
            setEmailStatus('idle');
            setEmailMessage('');
            setEmailVerificationStep(false);
            setVerificationCode(['', '', '', '', '', '']);
            success('Email changed successfully!');
        } catch (err: any) {
            setCodeError(err.message || 'Invalid verification code');
        } finally {
            setVerifyingCode(false);
        }
    };

    // ─── Password ───
    const handlePasswordChange = async () => {
        if (!Object.values(passwordValidation).every(v => v)) {
            error('Password does not meet all requirements');
            return;
        }
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            error('Passwords do not match!');
            return;
        }

        setIsSubmittingPassword(true);
        try {
            await userService.changePassword(passwordData.currentPassword, passwordData.newPassword);
            success('Password changed successfully!');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (err: any) {
            error(err.message || 'Failed to change password');
        } finally {
            setIsSubmittingPassword(false);
        }
    };

    // ─── Disconnect University Handler ───
    const handleDisconnectUniversity = async () => {
        try {
            setIsDisconnecting(true);
            await userService.disconnectFromUniversity();
            await refreshUser();
            success('Successfully disconnected from university');
            setShowDisconnectConfirm(false);
            setActiveTab('username');
        } catch (err: any) {
            error(err.message || 'Failed to disconnect from university');
        } finally {
            setIsDisconnecting(false);
        }
    };

    // ─── Delete Account Handlers ───
    const handleDeleteCodeChange = (index: number, value: string) => {
        if (value.length > 1) {
            const digits = value.replace(/\D/g, '').slice(0, 6).split('');
            const newCode = [...deleteCode];
            digits.forEach((digit, i) => { if (index + i < 6) newCode[index + i] = digit; });
            setDeleteCode(newCode);
            deleteCodeRefs.current[Math.min(index + digits.length, 5)]?.focus();
        } else if (/^\d$/.test(value) || value === '') {
            const newCode = [...deleteCode];
            newCode[index] = value;
            setDeleteCode(newCode);
            if (value && index < 5) deleteCodeRefs.current[index + 1]?.focus();
        }
        setDeleteCodeError('');
    };

    const handleDeleteCodeKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === 'Backspace' && !deleteCode[index] && index > 0) {
            deleteCodeRefs.current[index - 1]?.focus();
        }
    };

    const handleInitiateDeletion = async () => {
        setIsSendingDeleteCode(true);
        try {
            await userService.initiateAccountDeletion();
            setDeleteStep('code');
            setDeleteResendCooldown(60);
        } catch (err: any) {
            error(err.message || 'Failed to send verification code');
        } finally {
            setIsSendingDeleteCode(false);
        }
    };

    const handleResendDeleteCode = async () => {
        try {
            await userService.initiateAccountDeletion();
            setDeleteResendCooldown(60);
            setDeleteCodeError('New code sent! Check your email.');
            setTimeout(() => setDeleteCodeError(''), 3000);
        } catch (err: any) {
            setDeleteCodeError(err.message || 'Failed to resend code');
        }
    };

    const handleConfirmDeletion = async () => {
        const code = deleteCode.join('');
        if (code.length !== 6) { setDeleteCodeError('Please enter all 6 digits'); return; }
        setIsDeletingAccount(true);
        setDeleteCodeError('');
        try {
            await userService.confirmAccountDeletion(code);
            logout();
            window.history.replaceState({}, '', '/login');
            window.location.reload();
        } catch (err: any) {
            setDeleteCodeError(err.message || 'Invalid verification code');
        } finally {
            setIsDeletingAccount(false);
        }
    };

    const isPasswordFormValid = Object.values(passwordValidation).every(v => v) &&
        passwordData.newPassword === passwordData.confirmPassword &&
        passwordData.newPassword.length > 0 &&
        passwordData.currentPassword.length > 0;

    // ─── Status Icon Helpers ───
    const getStatusIcon = (status: 'idle' | 'checking' | 'available' | 'taken' | 'invalid') => {
        switch (status) {
            case 'checking': return <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-gray-600" />;
            case 'available': return <CheckCircle2 size={18} className="text-green-500" />;
            case 'taken': case 'invalid': return <XCircle size={18} className="text-red-500" />;
            default: return null;
        }
    };

    const getStatusColor = (status: 'idle' | 'checking' | 'available' | 'taken' | 'invalid') => {
        switch (status) {
            case 'available': return 'text-green-500';
            case 'taken': case 'invalid': return 'text-red-500';
            case 'checking': return 'text-blue-500';
            default: return 'text-gray-400';
        }
    };

    // ─── Cooldown Banner ───
    const CooldownBanner = ({ days, hours }: { days: number; hours: number }) => (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200 mb-6">
            <Clock size={20} className="text-[#FF0000] flex-shrink-0" />
            <div>
                <p className="text-[#FF0000] text-sm font-medium">Cooldown Active</p>
                <p className="text-red-600 text-xs mt-0.5">
                    You can change again in <span className="font-bold">{days} day{days !== 1 ? 's' : ''}</span> and <span className="font-bold">{hours} hour{hours !== 1 ? 's' : ''}</span>
                </p>
            </div>
        </div>
    );

    // ─── Confirmation Modal ───
    const ConfirmModal = ({ title, message, onConfirm, onCancel, loading }: {
        title: string; message: string; onConfirm: () => void; onCancel: () => void; loading?: boolean;
    }) => (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl"
            >
                <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 rounded-full bg-red-50">
                        <AlertTriangle size={24} className="text-[#FF0000]" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">{title}</h3>
                </div>
                <p className="text-gray-600 text-sm mb-6">{message}</p>
                <div className="flex gap-3 justify-end">
                    <button
                        onClick={onCancel}
                        disabled={loading}
                        className="px-5 py-2.5 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading}
                        className="px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-[#FF0000] hover:bg-[#CC0000] transition-colors shadow-lg shadow-red-500/20 disabled:opacity-50 flex items-center gap-2"
                    >
                        {loading && <Loader2 size={16} className="animate-spin" />}
                        Confirm
                    </button>
                </div>
            </motion.div>
        </div>
    );

    return (
        <div className="min-h-screen pt-5 md:pt-16 pb-12">
            <ToastContainer toasts={toasts} onClose={removeToast} />
            <div className="max-w-[1500px] mx-auto px-6">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-px bg-[#FF0000]"></div>
                        <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
                            Your Settings
                        </span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
                        Settings
                    </h1>
                    <p className="text-gray-500 text-base font-medium max-w-xl">
                        Manage your account security and preferences
                    </p>
                </div>

                {/* Tabs */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                    <div className="relative min-w-0 w-full md:w-auto">
                        <div className="md:hidden flex items-center justify-end gap-0.5 text-xs text-gray-400 mb-2 animate-pulse">
                            <div className="flex -space-x-1">
                                <ChevronRight size={12} />
                                <ChevronRight size={12} />
                                <ChevronRight size={12} />
                            </div>
                            <span className="ml-1">Scroll to view more</span>
                        </div>
                        <div className="overflow-x-auto scrollbar-hide w-full md:w-auto rounded-xl bg-gray-100">
                            <div className="flex flex-nowrap md:flex-wrap p-1 min-w-max">
                                {!isUniAdmin && (
                                <button
                                    onClick={() => setActiveTab('username')}
                                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'username'
                                        ? 'bg-white text-gray-900 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <AtSign size={16} />
                                    Username
                                </button>
                                )}
                                <button
                                    onClick={() => setActiveTab('email')}
                                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'email'
                                        ? 'bg-white text-gray-900 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <Mail size={16} />
                                    Email
                                </button>
                                <button
                                    onClick={() => setActiveTab('password')}
                                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'password'
                                        ? 'bg-white text-gray-900 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <KeyRound size={16} />
                                    Password
                                </button>
                                {!isUniAdmin && (
                                <button
                                    onClick={() => setActiveTab('blocked')}
                                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'blocked'
                                        ? 'bg-white text-gray-900 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <UserX size={16} />
                                    Blocked
                                    <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'blocked' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'
                                        }`}>
                                        {blockedUsers.length}
                                    </span>
                                </button>
                                )}
                                {user?.university_id && !isUniAdmin && (
                                <button
                                    onClick={() => setActiveTab('university')}
                                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'university'
                                        ? 'bg-white text-gray-900 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <GraduationCap size={16} />
                                    University
                                </button>
                                )}
                                <button
                                    onClick={() => setActiveTab('deleteaccount')}
                                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'deleteaccount'
                                        ? 'bg-white text-gray-900 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <Trash2 size={16} />
                                    Delete Account
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Content */}
                    {/* ═══════ USERNAME TAB ═══════ */}
                    {activeTab === 'username' && (
                        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm max-w-2xl">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="p-3 rounded-full bg-red-50 text-[#FF0000]">
                                    <AtSign size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">Change Username</h2>
                                    <p className="text-sm text-gray-500">Your current username is <span className="font-semibold text-gray-700">@{user?.username}</span></p>
                                </div>
                            </div>

                            {usernameCooldown.active ? (
                                <CooldownBanner days={usernameCooldown.days} hours={usernameCooldown.hours} />
                            ) : (
                                <div className="space-y-5">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">New Username</label>
                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">@</span>
                                            <input
                                                type="text"
                                                value={newUsername}
                                                onChange={(e) => handleUsernameInputChange(e.target.value)}
                                                className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-9 pr-12 text-gray-900 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all placeholder:text-gray-400"
                                                placeholder="new_username"
                                            />
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                                {getStatusIcon(usernameStatus)}
                                            </div>
                                        </div>
                                        {usernameMessage && (
                                            <p className={`text-xs mt-1.5 ml-1 ${getStatusColor(usernameStatus)}`}>{usernameMessage}</p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {[
                                            { label: 'At least 5 characters', check: newUsername.length >= 5 },
                                            { label: "Can't start with a digit", check: newUsername.length > 0 && !/^[0-9]/.test(newUsername) },
                                            { label: 'Letters, numbers, _ and - only', check: newUsername.length > 0 && /^[a-zA-Z0-9_-]+$/.test(newUsername) },
                                            { label: 'Cannot contain "admin"', check: newUsername.length > 0 && !newUsername.toLowerCase().includes('admin') },
                                        ].map((req, i) => (
                                            <div key={i} className="flex items-center gap-2 text-xs transition-colors duration-200">
                                                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${newUsername.length === 0 ? 'bg-gray-300' : req.check ? 'bg-green-500' : 'bg-red-400'}`} />
                                                <span className={newUsername.length === 0 ? 'text-gray-400' : req.check ? 'text-green-600 font-medium' : 'text-red-400'}>{req.label}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="pt-4 flex justify-end">
                                        <Button
                                            onClick={() => setShowUsernameConfirm(true)}
                                            disabled={usernameStatus !== 'available' || isSubmittingUsername}
                                            className="w-full sm:w-auto !bg-[#FF0000] hover:!bg-[#CC0000] !text-white !border-none py-3 px-8 rounded-xl font-semibold shadow-lg shadow-red-500/20 active:scale-[0.98] transition-all disabled:!bg-gray-100 disabled:!text-gray-400 disabled:shadow-none disabled:cursor-not-allowed text-xs md:text-sm"
                                        >
                                            {isSubmittingUsername ? (
                                                <>
                                                    <Loader2 size={18} className="animate-spin mr-2" />
                                                    Changing...
                                                </>
                                            ) : (
                                                'Change Username'
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ═══════ EMAIL TAB ═══════ */}
                    {activeTab === 'email' && (
                        isUniAdmin ? (
                            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm max-w-2xl">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="p-3 rounded-full bg-red-50 text-[#FF0000]">
                                        <Mail size={24} />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900">Change Email</h2>
                                        <p className="text-sm text-gray-500">University admin email cannot be changed directly</p>
                                    </div>
                                </div>
                                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 mb-6">
                                    <div className="flex items-start gap-3">
                                        <Shield size={20} className="text-gray-500 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <p className="text-gray-900 font-semibold text-sm mb-1">Email changes require manual review</p>
                                            <p className="text-gray-500 text-xs leading-relaxed">
                                                For security reasons, university admin email changes must be processed by our support team.
                                                Please contact us and we will assist you with the update.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="pt-2 flex justify-end">
                                    <button
                                        onClick={() => onNavigate('contactus')}
                                        className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[#FF0000] hover:bg-[#CC0000] transition-all shadow-lg shadow-red-500/20 active:scale-[0.98]"
                                    >
                                        <Mail size={16} />
                                        Contact Us
                                    </button>
                                </div>
                            </div>
                        ) : (
                        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm max-w-2xl">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="p-3 rounded-full bg-red-50 text-[#FF0000]">
                                    <Mail size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">Change Email</h2>
                                    <p className="text-sm text-gray-500">Your current email is <span className="font-semibold text-gray-700">{user?.email}</span></p>
                                </div>
                            </div>

                            {emailCooldown.active ? (
                                <CooldownBanner days={emailCooldown.days} hours={emailCooldown.hours} />
                            ) : emailVerificationStep ? (
                                /* ── Verification Code View ── */
                                <div className="text-center">
                                    <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-50 border-2 border-red-200 mx-auto mb-5">
                                        <Mail size={32} className="text-[#FF0000]" />
                                    </div>
                                    <h3 className="text-lg font-bold text-gray-900 mb-2">Verify Your New Email</h3>
                                    <p className="text-gray-500 text-sm mb-1">We've sent a 6-digit code to:</p>
                                    <p className="text-[#FF0000] font-medium text-base mb-6">{newEmail}</p>

                                    <div className="flex justify-center gap-2 mb-4">
                                        {verificationCode.map((digit, index) => (
                                            <input
                                                key={index}
                                                ref={(el) => { codeInputRefs.current[index] = el; }}
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={6}
                                                value={digit}
                                                onChange={(e) => handleCodeChange(index, e.target.value)}
                                                onKeyDown={(e) => handleCodeKeyDown(index, e)}
                                                className="w-12 h-14 text-center text-2xl font-bold bg-white text-gray-900 border-2 border-gray-200 rounded-xl focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/20 outline-none transition-all"
                                                autoFocus={index === 0}
                                            />
                                        ))}
                                    </div>

                                    {codeError && (
                                        <p className="text-sm text-red-500 mb-4">{codeError}</p>
                                    )}

                                    <p className="text-gray-400 text-xs mb-6">Code expires in 15 minutes</p>

                                    <Button
                                        onClick={handleVerifyEmailCode}
                                        disabled={verifyingCode || verificationCode.join('').length !== 6}
                                        className={`w-full py-3 rounded-xl font-medium transition-all mb-3 ${verifyingCode || verificationCode.join('').length !== 6
                                            ? '!bg-gray-200 !text-gray-400 !border-gray-300 cursor-not-allowed'
                                            : '!bg-[#FF0000] hover:!bg-[#CC0000] !text-white !border-none shadow-lg shadow-red-500/20'
                                            }`}
                                    >
                                        {verifyingCode ? (
                                            <>
                                                <Loader2 size={18} className="animate-spin inline mr-2" />
                                                Verifying...
                                            </>
                                        ) : 'Verify Email'}
                                    </Button>

                                    <button
                                        onClick={handleResendEmailCode}
                                        disabled={emailResendCooldown > 0}
                                        className="text-sm text-gray-500 hover:text-[#FF0000] transition-colors disabled:opacity-50 disabled:hover:text-gray-500"
                                    >
                                        {emailResendCooldown > 0 ? `Resend in ${emailResendCooldown}s` : "Didn't receive the code? Resend"}
                                    </button>

                                    <button
                                        onClick={() => {
                                            setEmailVerificationStep(false);
                                            setVerificationCode(['', '', '', '', '', '']);
                                            setCodeError('');
                                        }}
                                        className="text-sm text-gray-400 hover:text-gray-600 transition-colors mt-2"
                                    >
                                        Use a different email
                                    </button>
                                </div>
                            ) : (
                                /* ── Email Input View ── */
                                <div className="space-y-5">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">New Email Address</label>
                                        <div className="relative">
                                            <input
                                                type="email"
                                                value={newEmail}
                                                onChange={(e) => handleEmailInputChange(e.target.value)}
                                                className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 pr-12 text-gray-900 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all placeholder:text-gray-400"
                                                placeholder="new@email.com"
                                            />
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                                {getStatusIcon(emailStatus)}
                                            </div>
                                        </div>
                                        {emailMessage && (
                                            <p className={`text-xs mt-1.5 ml-1 ${getStatusColor(emailStatus)}`}>{emailMessage}</p>
                                        )}
                                    </div>

                                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                                        <p className="text-xs text-blue-600">
                                            A 6-digit verification code will be sent to your new email address. You'll need to enter this code to confirm the change.
                                        </p>
                                    </div>

                                    <div className="pt-4 flex justify-end">
                                        <Button
                                            onClick={() => setShowEmailConfirm(true)}
                                            disabled={emailStatus !== 'available' || isSubmittingEmail}
                                            className="w-full sm:w-auto !bg-[#FF0000] hover:!bg-[#CC0000] !text-white !border-none py-3 px-8 rounded-xl font-semibold shadow-lg shadow-red-500/20 active:scale-[0.98] transition-all disabled:!bg-gray-100 disabled:!text-gray-400 disabled:shadow-none disabled:cursor-not-allowed text-xs md:text-sm"
                                        >
                                            {isSubmittingEmail ? (
                                                <>
                                                    <Loader2 size={18} className="animate-spin mr-2" />
                                                    Sending code...
                                                </>
                                            ) : (
                                                'Change Email'
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                        )
                    )}

                    {/* ═══════ PASSWORD TAB ═══════ */}
                    {activeTab === 'password' && (
                        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm max-w-2xl">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="p-3 rounded-full bg-red-50 text-[#FF0000]">
                                    <Lock size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">Change Password</h2>
                                    <p className="text-sm text-gray-500">Update your password to keep your account secure</p>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
                                    <div className="relative">
                                        <input
                                            type={showCurrentPassword ? 'text' : 'password'}
                                            value={passwordData.currentPassword}
                                            onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                                            className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 pr-12 text-gray-900 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all placeholder:text-gray-400"
                                            placeholder="Enter current password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                                    <div className="relative">
                                        <input
                                            type={showNewPassword ? 'text' : 'password'}
                                            value={passwordData.newPassword}
                                            onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                                            className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 pr-12 text-gray-900 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all placeholder:text-gray-400"
                                            placeholder="Enter new password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowNewPassword(!showNewPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                        </button>
                                    </div>
                                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {[
                                            { check: passwordValidation.length, label: 'At least 8 characters' },
                                            { check: passwordValidation.uppercase, label: 'Uppercase letter' },
                                            { check: passwordValidation.lowercase, label: 'Lowercase letter' },
                                            { check: passwordValidation.digit, label: 'Number' },
                                            { check: passwordValidation.symbol, label: 'Special character' },
                                        ].map((req, i) => (
                                            <div key={i} className="flex items-center gap-2 text-xs transition-colors duration-200">
                                                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${req.check ? 'bg-green-500' : 'bg-gray-300'}`} />
                                                <span className={req.check ? 'text-green-600 font-medium' : 'text-gray-400'}>{req.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
                                    <input
                                        type="password"
                                        value={passwordData.confirmPassword}
                                        onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                        className={`w-full bg-white border rounded-xl py-3 px-4 text-gray-900 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all placeholder:text-gray-400 ${passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword
                                            ? 'border-red-300'
                                            : 'border-gray-200'
                                            }`}
                                        placeholder="Confirm new password"
                                    />
                                    {passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword && (
                                        <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                                            <X size={12} /> Passwords do not match
                                        </p>
                                    )}
                                </div>

                                <div className="pt-4 flex justify-end">
                                    <Button
                                        onClick={handlePasswordChange}
                                        disabled={!isPasswordFormValid || isSubmittingPassword}
                                        className="w-full sm:w-auto !bg-[#FF0000] hover:!bg-[#CC0000] !text-white !border-none py-3 px-8 rounded-xl font-semibold shadow-lg shadow-red-500/20 active:scale-[0.98] transition-all disabled:!bg-gray-100 disabled:!text-gray-400 disabled:shadow-none disabled:cursor-not-allowed text-xs md:text-sm"
                                    >
                                        {isSubmittingPassword ? (
                                            <>
                                                <Loader2 size={18} className="animate-spin mr-2" />
                                                Updating...
                                            </>
                                        ) : (
                                            'Update Password'
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ═══════ BLOCKED USERS TAB ═══════ */}
                    {activeTab === 'blocked' && (
                        <div>
                            {isLoadingBlocked ? (
                                <div className="flex flex-col items-center justify-center py-20">
                                    <Loader2 size={40} className="text-[#FF0000] animate-spin mb-4" />
                                    <p className="text-gray-500">Loading blocked users...</p>
                                </div>
                            ) : blockedUsers.length === 0 ? (
                                <div className="bg-white rounded-2xl p-12 border border-gray-100 text-center shadow-sm">
                                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                                        <Shield size={40} className="text-gray-300" />
                                    </div>
                                    <h3 className="text-2xl font-bold text-gray-900 mb-2">No Blocked Users</h3>
                                    <p className="text-gray-500 max-w-md mx-auto">
                                        You haven't blocked anyone yet. Blocked users won't be able to see your profile or contact you.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    {blockedUsers.map((blockedUser, index) => (
                                        <motion.div
                                            key={blockedUser.id}
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.05 }}
                                            className="flex items-center justify-between p-4 bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center overflow-hidden text-white font-bold ring-2 ring-white shadow-sm">
                                                    {blockedUser.profile_picture ? (
                                                        <img src={blockedUser.profile_picture} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        blockedUser.name?.charAt(0) || '?'
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-gray-900">{blockedUser.name}</p>
                                                    <p className="text-sm text-gray-500">@{blockedUser.username}</p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleUnblockUser(blockedUser.id)}
                                                disabled={isBlocking}
                                                className="px-4 py-2 rounded-lg bg-gray-100 border border-gray-200 text-sm font-medium text-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all flex items-center gap-2 disabled:opacity-50"
                                            >
                                                <Shield size={14} />
                                                Unblock
                                            </button>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ═══════ UNIVERSITY TAB ═══════ */}
                    {activeTab === 'university' && user?.university_id && (
                        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm max-w-2xl">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="p-3 rounded-full bg-red-50 text-[#FF0000]">
                                    <GraduationCap size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">University Affiliation</h2>
                                    <p className="text-sm text-gray-500">Manage your university connection</p>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 mb-6">
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-gray-500">University</span>
                                        <span className="text-sm font-semibold text-gray-900">{user.university_name || user.university || 'Affiliated'}</span>
                                    </div>
                                    {user.university_email && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-gray-500">University Email</span>
                                        <span className="text-sm font-medium text-gray-700">{user.university_email}</span>
                                    </div>
                                    )}
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-gray-500">Status</span>
                                        <span className="flex items-center gap-1.5 text-sm font-medium text-green-600">
                                            <CheckCircle2 size={14} />
                                            Verified Student
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 mb-6">
                                <div className="flex items-start gap-3">
                                    <AlertTriangle size={20} className="text-amber-600 mt-0.5 flex-shrink-0" />
                                    <div>
                                        <p className="text-amber-800 font-semibold text-sm mb-1">What happens when you disconnect</p>
                                        <ul className="text-amber-700 text-xs leading-relaxed space-y-1 list-disc ml-4">
                                            <li>Your account type will change from Student to regular User</li>
                                            <li>You will lose access to university-only events</li>
                                            <li>Your department affiliation will be removed</li>
                                            <li>You can re-affiliate later by submitting a new request</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2 flex justify-end">
                                <button
                                    onClick={() => setShowDisconnectConfirm(true)}
                                    className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[#FF0000] hover:bg-[#CC0000] transition-all shadow-lg shadow-red-500/20 active:scale-[0.98]"
                                >
                                    <Unlink size={16} />
                                    Disconnect from University
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ═══════ DELETE ACCOUNT TAB ═══════ */}
                    {activeTab === 'deleteaccount' && (
                        isUniAdmin ? (
                            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm max-w-2xl">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="p-3 rounded-full bg-red-50 text-[#FF0000]">
                                        <Trash2 size={24} />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900">Delete Account</h2>
                                        <p className="text-sm text-gray-500">University admin accounts cannot be deleted directly</p>
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 mb-6">
                                    <div className="flex items-start gap-3">
                                        <Shield size={20} className="text-gray-500 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <p className="text-gray-900 font-semibold text-sm mb-1">Admin account deletion requires manual review</p>
                                            <p className="text-gray-500 text-xs leading-relaxed">
                                                For security reasons, university admin accounts cannot be self-deleted.
                                                Please contact our support team and we will assist you with the process.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-2 flex justify-end">
                                    <button
                                        onClick={() => onNavigate('contactus')}
                                        className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[#FF0000] hover:bg-[#CC0000] transition-all shadow-lg shadow-red-500/20 active:scale-[0.98]"
                                    >
                                        <Mail size={16} />
                                        Contact Us
                                    </button>
                                </div>
                            </div>
                        ) : (
                        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm max-w-2xl">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="p-3 rounded-full bg-red-50 text-[#FF0000]">
                                    <Trash2 size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">Delete Account</h2>
                                    <p className="text-sm text-gray-500">Permanently delete your account and all data</p>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-red-50 border border-red-200 mb-6">
                                <div className="flex items-start gap-3">
                                    <AlertTriangle size={20} className="text-[#FF0000] mt-0.5 flex-shrink-0" />
                                    <div>
                                        <p className="text-[#FF0000] font-semibold text-sm mb-1">This action is permanent and irreversible</p>
                                        <p className="text-red-600/80 text-xs leading-relaxed">
                                            Deleting your account will permanently remove all your data including your profile,
                                            events, registrations, connections, messages, and all other associated information.
                                            This cannot be undone.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2 flex justify-end">
                                <button
                                    onClick={() => { setShowDeleteConfirm(true); setDeleteStep('warning'); setDeleteCode(['', '', '', '', '', '']); setDeleteCodeError(''); }}
                                    className="px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[#FF0000] hover:bg-[#CC0000] transition-all shadow-lg shadow-red-500/20 active:scale-[0.98]"
                                >
                                    Delete Account
                                </button>
                            </div>
                        </div>
                        )
                    )}
            </div>

            {/* ═══════ CONFIRMATION MODALS ═══════ */}
            <AnimatePresence>
                {showUsernameConfirm && (
                    <ConfirmModal
                        title="Change Username?"
                        message={`Are you sure you want to change your username to @${newUsername.trim()}? You won't be able to change it again for 20 days.`}
                        onConfirm={handleUsernameSubmit}
                        onCancel={() => setShowUsernameConfirm(false)}
                        loading={isSubmittingUsername}
                    />
                )}
                {showDisconnectConfirm && (
                    <ConfirmModal
                        title="Disconnect from University?"
                        message={`Are you sure you want to disconnect from ${user?.university_name || user?.university || 'your university'}? Your account type will change to regular user and you will lose access to university-only events.`}
                        onConfirm={handleDisconnectUniversity}
                        onCancel={() => setShowDisconnectConfirm(false)}
                        loading={isDisconnecting}
                    />
                )}
                {showEmailConfirm && (
                    <ConfirmModal
                        title="Change Email?"
                        message={`A verification code will be sent to ${newEmail.trim()}. You won't be able to change your email again for 20 days after confirming.`}
                        onConfirm={handleEmailSubmit}
                        onCancel={() => setShowEmailConfirm(false)}
                        loading={isSubmittingEmail}
                    />
                )}
                {showDeleteConfirm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl"
                        >
                            {deleteStep === 'warning' ? (
                                <>
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="p-2 rounded-full bg-red-50">
                                            <AlertTriangle size={24} className="text-[#FF0000]" />
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-900">Delete Your Account?</h3>
                                    </div>
                                    <p className="text-gray-600 text-sm mb-2">
                                        Your account and <span className="font-semibold text-gray-800">all associated data</span> will be permanently deleted and cannot be recovered. This includes:
                                    </p>
                                    <ul className="text-sm text-gray-500 mb-6 space-y-1 ml-4 list-disc">
                                        <li>Your profile and personal information</li>
                                        <li>All events you created</li>
                                        <li>Registrations, connections, and messages</li>
                                        <li>Likes, wishlists, and comments</li>
                                    </ul>
                                    <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg mb-6 font-medium">
                                        A 6-digit verification code will be sent to your email to confirm this action.
                                    </p>
                                    <div className="flex gap-3 justify-end">
                                        <button
                                            onClick={() => setShowDeleteConfirm(false)}
                                            disabled={isSendingDeleteCode}
                                            className="px-5 py-2.5 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            onClick={handleInitiateDeletion}
                                            disabled={isSendingDeleteCode}
                                            className="px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-[#FF0000] hover:bg-[#CC0000] transition-colors shadow-lg shadow-red-500/20 disabled:opacity-50 flex items-center gap-2"
                                        >
                                            {isSendingDeleteCode && <Loader2 size={16} className="animate-spin" />}
                                            {isSendingDeleteCode ? 'Sending Code...' : 'Yes, Delete Account'}
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="text-center">
                                        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-50 border-2 border-red-200 mx-auto mb-5">
                                            <Mail size={32} className="text-[#FF0000]" />
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-900 mb-2">Enter Verification Code</h3>
                                        <p className="text-gray-500 text-sm mb-1">We've sent a 6-digit code to:</p>
                                        <p className="text-[#FF0000] font-medium text-base mb-6">{user?.email}</p>

                                        <div className="flex justify-center gap-2 mb-4">
                                            {deleteCode.map((digit, index) => (
                                                <input
                                                    key={index}
                                                    ref={(el) => { deleteCodeRefs.current[index] = el; }}
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={6}
                                                    value={digit}
                                                    onChange={(e) => handleDeleteCodeChange(index, e.target.value)}
                                                    onKeyDown={(e) => handleDeleteCodeKeyDown(index, e)}
                                                    className="w-12 h-14 text-center text-2xl font-bold bg-white text-gray-900 border-2 border-gray-200 rounded-xl focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/20 outline-none transition-all"
                                                    autoFocus={index === 0}
                                                />
                                            ))}
                                        </div>

                                        {deleteCodeError && (
                                            <p className={`text-sm mb-4 ${deleteCodeError.includes('sent') ? 'text-green-500' : 'text-red-500'}`}>{deleteCodeError}</p>
                                        )}

                                        <p className="text-gray-400 text-xs mb-6">Code expires in 15 minutes</p>

                                        <button
                                            onClick={handleConfirmDeletion}
                                            disabled={isDeletingAccount || deleteCode.join('').length !== 6}
                                            className={`w-full py-3 rounded-xl font-medium transition-all mb-3 ${isDeletingAccount || deleteCode.join('').length !== 6
                                                ? 'bg-gray-200 text-gray-400 border border-gray-300 cursor-not-allowed'
                                                : 'bg-[#FF0000] hover:bg-[#CC0000] text-white border-none shadow-lg shadow-red-500/20'
                                                }`}
                                        >
                                            {isDeletingAccount ? (
                                                <span className="flex items-center justify-center gap-2">
                                                    <Loader2 size={18} className="animate-spin" />
                                                    Deleting Account...
                                                </span>
                                            ) : 'Confirm & Delete Account'}
                                        </button>

                                        <button
                                            onClick={handleResendDeleteCode}
                                            disabled={deleteResendCooldown > 0}
                                            className="text-sm text-gray-500 hover:text-[#FF0000] transition-colors disabled:opacity-50 disabled:hover:text-gray-500"
                                        >
                                            {deleteResendCooldown > 0 ? `Resend in ${deleteResendCooldown}s` : "Didn't receive the code? Resend"}
                                        </button>

                                        <button
                                            onClick={() => setShowDeleteConfirm(false)}
                                            disabled={isDeletingAccount}
                                            className="text-sm text-gray-400 hover:text-gray-600 transition-colors mt-2 disabled:opacity-50"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};
