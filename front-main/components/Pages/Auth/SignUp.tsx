import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../../UI/Button';
import { Check, ChevronRight, User, Briefcase, Eye, EyeOff, ArrowLeft, CheckCircle2, XCircle, AlertCircle, Camera, Upload, X, Building2, Users, GraduationCap, Clock, Info, ChevronDown, Search, Mail, Loader2 } from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import authService from '../../../services/authService';
import universityService, { University } from '../../../services/universityService';
import { InterestsSelect } from '../../UI/InterestsSelect';
import { LocationAutocomplete } from '../../UI/LocationAutocomplete';
import { CustomSelectPicker } from '../../UI/CustomSelectPicker';
import avatarService, { AVATAR_CONFIG, createAvatarPreview, validateAvatarFile } from '../../../services/avatarService';
import { ImageCropModal } from '../../UI/ImageCropModal';
import { TermsModal } from '../../UI/TermsModal';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

interface SignUpProps {
  onNavigate: (page: PageType, data?: any) => void;
  redirectTo?: PageType;
  redirectData?: any;
}

type UserType = 'user' | 'host' | 'student' | 'professor' | 'unihost' | 'recruiter';

const inputClass = "w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all";

export const SignUp: React.FC<SignUpProps> = ({ onNavigate, redirectTo, redirectData }) => {
  const { signup, refreshUser } = useAuth();
  const [step, setStep] = useState(0);
  const [userType, setUserType] = useState<UserType | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailExistsStep, setEmailExistsStep] = useState(false);
  const [googleData, setGoogleData] = useState<{email: string; firstName: string; lastName: string; credential: string} | null>(null);

  // Verification code state
  const [showVerificationCode, setShowVerificationCode] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState(['', '', '', '', '', '']);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [resendingCode, setResendingCode] = useState(false);
  const [codeError, setCodeError] = useState('');
  const codeInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [emailVerificationToken, setEmailVerificationToken] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Avatar state
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [showCropModal, setShowCropModal] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);

  // University state (for student, professor, unihost)
  const [universities, setUniversities] = useState<University[]>([]);
  const [selectedUniversity, setSelectedUniversity] = useState<University | null>(null);
  const [universityDropdownOpen, setUniversityDropdownOpen] = useState(false);
  const [universitySearch, setUniversitySearch] = useState('');
  const [detectedUniversity, setDetectedUniversity] = useState<University | null>(null);
  const [emailDomainValid, setEmailDomainValid] = useState<boolean | null>(null);
  const [emailDomainMessage, setEmailDomainMessage] = useState('');
  const universityDropdownRef = useRef<HTMLDivElement>(null);
  const [customUniversityName, setCustomUniversityName] = useState('');

  // Form data
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '',
    company: '',
    location: '',
    bio: '',
    interests: [] as string[],
    company_name: '',
    company_description: '',
    year_of_study: '',
    industry: '',
    company_website: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Username validation
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [usernameMessage, setUsernameMessage] = useState('');
  const [usernameCheckTimeout, setUsernameCheckTimeout] = useState<NodeJS.Timeout | null>(null);

  // Password validation
  const [passwordValidation, setPasswordValidation] = useState({
    length: false, uppercase: false, lowercase: false, digit: false, symbol: false,
  });

  // Terms
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [termsModalTab, setTermsModalTab] = useState<'terms' | 'privacy'>('terms');

  const [roleCategory, setRoleCategory] = useState<'university' | 'professional' | 'corporate' | null>(null);
  const isUniRole = userType === 'student' || userType === 'professor' || userType === 'unihost';

  // Load universities on mount
  useEffect(() => {
    const loadUniversities = async () => {
      try {
        const unis = await universityService.getAll();
        setUniversities(unis);
      } catch (error) {
        console.error('Failed to load universities:', error);
      }
    };
    loadUniversities();
  }, []);

  // Auto-detect university from email
  useEffect(() => {
    if (!isUniRole) return;
    const detectUniversity = async () => {
      if (formData.email && formData.email.includes('@')) {
        try {
          const result = await universityService.detectByEmail(formData.email);
          if (result.detected && result.university) {
            setDetectedUniversity(result.university);
            if (!selectedUniversity) {
              setSelectedUniversity(result.university);
            }
          } else {
            setDetectedUniversity(null);
          }
        } catch {
          setDetectedUniversity(null);
        }
      }
    };
    const timeout = setTimeout(detectUniversity, 500);
    return () => clearTimeout(timeout);
  }, [formData.email, isUniRole]);

  // Validate email domain against selected university (skip for "Other")
  useEffect(() => {
    if (isUniRole && selectedUniversity && selectedUniversity.id !== 'other' && formData.email && formData.email.includes('@')) {
      const validation = universityService.validateEmailDomain(formData.email, selectedUniversity);
      setEmailDomainValid(validation.valid);
      setEmailDomainMessage(validation.message);
    } else {
      setEmailDomainValid(null);
      setEmailDomainMessage('');
    }
  }, [formData.email, selectedUniversity, isUniRole]);

  // Close university dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (universityDropdownRef.current && !universityDropdownRef.current.contains(event.target as Node)) {
        setUniversityDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Google Sign-In
  const handleGoogleCallback = async (response: any) => {
    setError('');
    try {
      const token = response.credential;
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map((c) =>
        '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
      ).join(''));
      const payload = JSON.parse(jsonPayload);
      const nameParts = payload.name ? payload.name.split(' ') : [];
      setGoogleData({
        email: payload.email,
        firstName: nameParts[0] || payload.given_name || '',
        lastName: nameParts.slice(1).join(' ') || payload.family_name || '',
        credential: token,
      });
      setFormData(prev => ({
        ...prev,
        email: payload.email,
        first_name: nameParts[0] || payload.given_name || '',
        last_name: nameParts.slice(1).join(' ') || payload.family_name || '',
      }));
      setStep(1);
    } catch (err: any) {
      setError(err.message || 'Google sign up failed. Please try again.');
    }
  };

  const [googleReady, setGoogleReady] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || step !== 1 || isUniRole) return;
    const initializeGoogle = () => {
      const tryInit = () => {
        if (window.google && googleButtonRef.current) {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleCallback,
            ux_mode: 'popup',
          });
          window.google.accounts.id.renderButton(googleButtonRef.current, {
            theme: 'outline', size: 'large', width: 280, text: 'signup_with',
          });
          setGoogleReady(true);
        } else if (!googleButtonRef.current) {
          setTimeout(tryInit, 100);
        }
      };
      tryInit();
    };
    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript && window.google) {
      initializeGoogle();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initializeGoogle;
    document.head.appendChild(script);
  }, [step, isUniRole]);

  // Username check
  const checkUsername = async (username: string) => {
    if (username.length < 5) { setUsernameStatus('invalid'); setUsernameMessage('Username must be at least 5 characters'); return; }
    if (username[0].match(/[0-9]/)) { setUsernameStatus('invalid'); setUsernameMessage('Username cannot start with a digit'); return; }
    if (!username.match(/^[a-zA-Z0-9_-]+$/)) { setUsernameStatus('invalid'); setUsernameMessage('Username can only contain letters, numbers, underscores, and hyphens'); return; }
    if (username.toLowerCase().includes('admin')) { setUsernameStatus('invalid'); setUsernameMessage('Username cannot contain "admin"'); return; }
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
  };

  const handleUsernameChange = (value: string) => {
    updateFormData('username', value);
    setUsernameStatus('idle');
    setUsernameMessage('');
    if (usernameCheckTimeout) clearTimeout(usernameCheckTimeout);
    if (value.trim()) {
      const timeout = setTimeout(() => checkUsername(value.trim()), 500);
      setUsernameCheckTimeout(timeout);
    }
  };

  // Password validation
  useEffect(() => {
    const pwd = formData.password;
    setPasswordValidation({
      length: pwd.length >= 8,
      uppercase: /[A-Z]/.test(pwd),
      lowercase: /[a-z]/.test(pwd),
      digit: /[0-9]/.test(pwd),
      symbol: /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?/]/.test(pwd),
    });
  }, [formData.password]);

  const variants = {
    enter: (direction: number) => ({ x: direction > 0 ? 50 : -50, opacity: 0 }),
    center: { zIndex: 1, x: 0, opacity: 1 },
    exit: (direction: number) => ({ zIndex: 0, x: direction < 0 ? 50 : -50, opacity: 0 }),
  };

  const isStepValid = () => {
    if (step === 1) {
      if (googleData) {
        return formData.username.trim() !== '' && usernameStatus === 'available' && acceptedTerms;
      }
      return (
        formData.first_name.trim() !== '' && formData.last_name.trim() !== '' &&
        formData.username.trim() !== '' && usernameStatus === 'available' &&
        formData.email.trim() !== '' && formData.password.trim() !== '' &&
        Object.values(passwordValidation).every(v => v) &&
        formData.password === formData.confirmPassword && acceptedTerms
      );
    }
    if (step === 2) {
      if (userType === 'host') {
        return formData.company_name.trim() !== '' && formData.location.trim() !== '' && formData.company_description.trim() !== '';
      }
      if (userType === 'unihost') {
        const uniValid = selectedUniversity !== null && (selectedUniversity.id !== 'other' || customUniversityName.trim() !== '');
        return uniValid && formData.company_name.trim() !== '' && formData.location.trim() !== '' && formData.company_description.trim() !== '';
      }
      if (userType === 'professor') {
        const uniValid = selectedUniversity !== null && (selectedUniversity.id !== 'other' || customUniversityName.trim() !== '');
        return uniValid && formData.location.trim() !== '';
      }
      if (userType === 'student') {
        const uniValid = selectedUniversity !== null && (selectedUniversity.id !== 'other' || customUniversityName.trim() !== '');
        return uniValid && formData.role.trim() !== '' && formData.year_of_study.trim() !== '' && formData.location.trim() !== '';
      }
      if (userType === 'recruiter') {
        return formData.company_name.trim() !== '' && formData.location.trim() !== '';
      }
      // user
      return formData.role.trim() !== '' && formData.location.trim() !== '';
    }
    if (step === 3) return true;
    if (step === 4) return true;
    return false;
  };

  const handleBack = () => {
    if (step === 0) {
      if (roleCategory) {
        setRoleCategory(null);
      } else {
        window.history.back();
      }
    } else if (step === 1) {
      setStep(0);
    } else if (step === 4 && (userType === 'unihost' || userType === 'host' || userType === 'recruiter')) {
      setStep(2); // Skip step 3 going back
    } else {
      setStep(prev => prev - 1);
    }
  };

  const handleNext = async () => {
    if (isLoading) return;
    setError('');

    if (step === 1) {
      if (googleData) { setStep(2); return; }
      if (!formData.first_name.trim()) { setError('First name is required'); return; }
      if (!formData.last_name.trim()) { setError('Last name is required'); return; }
      if (!formData.username.trim()) { setError('Username is required'); return; }
      if (usernameStatus !== 'available') { setError('Please choose an available username'); return; }
      if (!formData.email.trim()) { setError('Email is required'); return; }

      // Check if email exists
      setIsLoading(true);
      try {
        const { available } = await authService.checkEmailAvailability(formData.email);
        if (!available) { setIsLoading(false); setEmailExistsStep(true); return; }
      } catch {
        setIsLoading(false);
      }

      if (!formData.password.trim()) { setIsLoading(false); setError('Password is required'); return; }
      if (!Object.values(passwordValidation).every(v => v)) { setIsLoading(false); setError('Password does not meet all requirements'); return; }
      if (formData.password !== formData.confirmPassword) { setIsLoading(false); setError('Passwords do not match'); return; }
      if (!acceptedTerms) { setIsLoading(false); setError('You must accept the Terms of Use and Privacy Policy'); return; }

      // Send verification code only — account is NOT created yet
      try {
        await authService.sendVerificationCode(formData.email);
        setRegisteredEmail(formData.email);
        setShowVerificationCode(true);
        setResendCooldown(60);
      } catch (err: any) {
        if (err.message && err.message.toLowerCase().includes('email already registered')) {
          setEmailExistsStep(true);
        } else {
          setError(err.message || 'Failed to send verification code. Please try again.');
        }
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (step === 2) {
      if (userType === 'host') {
        if (!formData.company_name.trim()) { setError('Company / Organization Name is required'); return; }
        if (!formData.location.trim()) { setError('Location is required'); return; }
        if (!formData.company_description.trim()) { setError('Organization Description is required'); return; }
        setStep(4); return; // Skip step 3 for host
      }
      if (userType === 'unihost') {
        if (!formData.company_name.trim()) { setError('Organization Name is required'); return; }
        if (!formData.location.trim()) { setError('Location is required'); return; }
        if (!formData.company_description.trim()) { setError('Organization Description is required'); return; }
        setStep(4); return; // Skip step 3 for unihost
      }
      if (userType === 'recruiter') {
        if (!formData.company_name.trim()) { setError('Company Name is required'); return; }
        if (!formData.location.trim()) { setError('Location is required'); return; }
        setStep(4); return; // Skip step 3 for recruiter
      }
      if (userType === 'student') {
        if (!formData.role.trim()) { setError('Major / Field of Study is required'); return; }
        if (!formData.year_of_study.trim()) { setError('Year of Study is required'); return; }
      }
      if (!formData.location.trim()) { setError('Location is required'); return; }
    }

    setStep(prev => Math.min(prev + 1, 4));
  };

  // Verification code handlers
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

  const handleVerifyCode = async () => {
    const code = verificationCode.join('');
    if (code.length !== 6) { setCodeError('Please enter all 6 digits'); return; }
    setVerifyingCode(true);
    setCodeError('');
    try {
      // Verify the code and get a signed token (no account created yet)
      const { verification_token } = await authService.verifyCodeOnly(registeredEmail, code);
      setEmailVerificationToken(verification_token);
      setShowVerificationCode(false);
      setVerificationCode(['', '', '', '', '', '']);
      setStep(2);
    } catch (err: any) {
      setCodeError(err.message || 'Invalid verification code. Please try again.');
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleResendCode = async () => {
    setResendingCode(true);
    setCodeError('');
    try {
      await authService.resendVerificationCode(registeredEmail);
      setResendCooldown(60);
      setCodeError('New code sent! Check your email.');
      setTimeout(() => setCodeError(''), 3000);
    } catch {
      setCodeError('Failed to resend code. Please try again.');
    } finally {
      setResendingCode(false);
    }
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      if (googleData) {
        // Google OAuth flow — separate path, unchanged
        await authService.signupWithGoogle(
          googleData.credential,
          formData.username,
          (userType as 'user' | 'host') || 'user',
          acceptedTerms,
          acceptedTerms
        );
        await refreshUser();

        // Update profile with data from steps 2-4
        const { default: userService } = await import('../../../services/userService');
        const isOtherUni = selectedUniversity?.id === 'other';
        await userService.updateProfile({
          role: formData.role || undefined,
          company: isUniRole ? (isOtherUni ? customUniversityName : (selectedUniversity?.name || '')) : (formData.company || undefined),
          location: formData.location || undefined,
          bio: (userType === 'unihost' || userType === 'host') ? formData.company_description : (formData.bio || undefined),
          interests: formData.interests.length > 0 ? formData.interests : undefined,
          university_id: (isUniRole && !isOtherUni) ? selectedUniversity?.id : undefined,
          company_name: (userType === 'host' || userType === 'unihost' || userType === 'recruiter') ? formData.company_name : undefined,
          company_description: (userType === 'host' || userType === 'unihost') ? formData.company_description : undefined,
          year_of_study: userType === 'student' ? formData.year_of_study : undefined,
          requested_university_name: isOtherUni ? customUniversityName : undefined,
          requested_user_type: isOtherUni ? userType : undefined,
        });
      } else {
        // Deferred signup flow — create account NOW with ALL data + verification token
        const isOtherUni = selectedUniversity?.id === 'other';
        await signup({
          first_name: formData.first_name,
          last_name: formData.last_name,
          username: formData.username,
          email: formData.email,
          password: formData.password,
          user_type: userType || 'user',
          terms_accepted: acceptedTerms,
          privacy_accepted: acceptedTerms,
          // Profile data from steps 2-4
          role: formData.role || undefined,
          company: isUniRole ? (isOtherUni ? customUniversityName : (selectedUniversity?.name || '')) : (formData.company || undefined),
          location: formData.location || undefined,
          bio: (userType === 'unihost' || userType === 'host') ? formData.company_description : (formData.bio || undefined),
          interests: formData.interests.length > 0 ? formData.interests.join(',') : undefined,
          university_id: (isUniRole && !isOtherUni) ? selectedUniversity?.id : undefined,
          company_name: (userType === 'host' || userType === 'unihost' || userType === 'recruiter') ? formData.company_name : undefined,
          company_description: (userType === 'host' || userType === 'unihost') ? formData.company_description : undefined,
          year_of_study: userType === 'student' ? formData.year_of_study : undefined,
          // Signed proof of email verification
          email_verification_token: emailVerificationToken,
        });
      }

      if (avatarFile) {
        setAvatarUploading(true);
        try { await avatarService.uploadAvatar(avatarFile); } catch {}
        finally { setAvatarUploading(false); }
      }
      await refreshUser();
      // Replace signup in history so back button doesn't return here
      window.history.replaceState({}, '', `/${redirectTo || 'allevents'}`);
      onNavigate(redirectTo || 'allevents', redirectData);
    } catch (err: any) {
      setError(err.message || 'Failed to complete signup. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const updateFormData = (field: string, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getUsernameIcon = () => {
    switch (usernameStatus) {
      case 'checking': return <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-gray-600" />;
      case 'available': return <CheckCircle2 size={18} className="text-green-500" />;
      case 'taken': case 'invalid': return <XCircle size={18} className="text-red-500" />;
      default: return null;
    }
  };

  const getUsernameColor = () => {
    switch (usernameStatus) {
      case 'available': return 'text-green-500';
      case 'taken': case 'invalid': return 'text-red-500';
      case 'checking': return 'text-blue-500';
      default: return 'text-gray-400';
    }
  };

  // Shared university dropdown component
  const renderUniversityDropdown = () => (
    <div ref={universityDropdownRef}>
      <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">
        {userType === 'unihost' ? 'Affiliated University *' : 'University *'}
      </label>
      <div className="relative">
        <button
          type="button"
          onClick={() => setUniversityDropdownOpen(!universityDropdownOpen)}
          className={`w-full ${inputClass} pl-10 pr-10 text-left flex items-center justify-between`}
        >
          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <span className={selectedUniversity ? 'text-gray-900' : 'text-gray-400'}>
            {selectedUniversity
              ? (selectedUniversity.id === 'other' ? 'My university is not listed' : selectedUniversity.name)
              : (userType === 'unihost' ? 'Select affiliated university' : 'Select your university')}
          </span>
          <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-transform ${universityDropdownOpen ? 'rotate-180' : ''}`} size={18} />
        </button>

        {universityDropdownOpen && (
          <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
            <div className="p-2 border-b border-gray-100">
              <div className="relative">
                <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search universities..."
                  value={universitySearch}
                  onChange={(e) => setUniversitySearch(e.target.value)}
                  className="w-full pl-7 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-[#FF0000]/50"
                />
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto">
              {universities
                .filter(uni => uni.name.toLowerCase().includes(universitySearch.toLowerCase()) || uni.domain.toLowerCase().includes(universitySearch.toLowerCase()))
                .map(uni => (
                  <button
                    key={uni.id}
                    type="button"
                    onClick={() => { setSelectedUniversity(uni); setUniversityDropdownOpen(false); setUniversitySearch(''); }}
                    className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors flex items-center justify-between ${selectedUniversity?.id === uni.id ? 'bg-red-50' : ''}`}
                  >
                    <div>
                      <p className="text-gray-900 text-sm font-medium">{uni.name}</p>
                      <p className="text-gray-400 text-xs">@{uni.domain}</p>
                    </div>
                    {selectedUniversity?.id === uni.id && <CheckCircle2 size={16} className="text-[#FF0000]" />}
                    {detectedUniversity?.id === uni.id && selectedUniversity?.id !== uni.id && (
                      <span className="text-xs text-green-500 bg-green-50 px-2 py-0.5 rounded">Detected</span>
                    )}
                  </button>
                ))
              }
              {universities.filter(uni => uni.name.toLowerCase().includes(universitySearch.toLowerCase()) || uni.domain.toLowerCase().includes(universitySearch.toLowerCase())).length === 0 && (
                <p className="px-4 py-3 text-gray-400 text-sm text-center">No universities found</p>
              )}
              {/* "Other" option */}
              <button
                type="button"
                onClick={() => {
                  setSelectedUniversity({ id: 'other', name: 'Other', domain: '' });
                  setUniversityDropdownOpen(false);
                  setUniversitySearch('');
                }}
                className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors flex items-center gap-3 border-t border-gray-100 ${selectedUniversity?.id === 'other' ? 'bg-red-50' : ''}`}
              >
                <AlertCircle size={16} className="text-gray-400 flex-shrink-0" />
                <div>
                  <p className="text-gray-600 text-sm font-medium">My university is not listed</p>
                  <p className="text-gray-400 text-xs">You'll be registered as an attendee</p>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>
      {selectedUniversity && selectedUniversity.id !== 'other' && emailDomainMessage && (
        <p className={`text-xs mt-1 ml-1 flex items-center gap-1 ${emailDomainValid ? 'text-green-500' : 'text-yellow-600'}`}>
          {emailDomainValid ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
          {emailDomainMessage}
        </p>
      )}
      {selectedUniversity && selectedUniversity.id !== 'other' && !emailDomainValid && (
        <p className="text-xs text-gray-400 mt-1 ml-1">You can still register, but verification may take longer</p>
      )}
      {selectedUniversity?.id === 'other' && (
        <div className="mt-3">
          <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">University Name *</label>
          <input
            type="text"
            placeholder="Enter your university name"
            value={customUniversityName}
            onChange={(e) => setCustomUniversityName(e.target.value)}
            className={inputClass}
          />
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen pt-20 flex items-center justify-center relative overflow-hidden">
      <div className="container mx-auto px-6 relative z-10 flex justify-center">
        <div className="w-full max-w-md bg-white/80 rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.05)] p-8 border border-white/50">
          {/* Progress Indicator */}
          {!emailExistsStep && !showVerificationCode && step > 0 && (
            <div className="flex justify-center items-center gap-2 mb-8">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${step >= i ? 'w-8 bg-[#FF0000]' : 'w-2 bg-gray-200'}`} />
              ))}
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{error}</div>
          )}

          <AnimatePresence mode="wait" custom={1}>
            {/* Email Already Registered */}
            {emailExistsStep && (
              <motion.div key="emailExists" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="text-center">
                <div className="flex items-center justify-center w-20 h-20 rounded-full bg-red-50 border-2 border-red-200 mx-auto mb-6">
                  <AlertCircle size={40} className="text-[#FF0000]" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-3">Email Already Registered</h2>
                <p className="text-gray-500 text-sm mb-8 max-w-sm mx-auto">This email address is already associated with an account. Please log in instead.</p>
                <button onClick={() => onNavigate('login')} className="w-full py-3 bg-transparent text-[#FF0000] border border-[#FF0000] rounded-xl font-medium hover:bg-[#FF0000] hover:text-white transition-all duration-300 mb-3">Go to Login</button>
                <button onClick={() => setEmailExistsStep(false)} className="w-full py-2 text-gray-500 hover:text-gray-700 transition-colors text-sm font-medium">Try Another Email</button>
              </motion.div>
            )}

            {/* Verification Code Screen */}
            {showVerificationCode && (
              <motion.div key="verificationCode" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="text-center">
                <div className="flex items-center justify-center w-20 h-20 rounded-full bg-red-50 border-2 border-red-200 mx-auto mb-6">
                  <Mail size={40} className="text-[#FF0000]" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-3">Verify Your Email</h2>
                <p className="text-gray-500 text-sm mb-2">We've sent a 6-digit code to:</p>
                <p className="text-[#FF0000] font-medium text-base mb-6">{registeredEmail}</p>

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
                  <p className={`text-sm mb-4 ${codeError.includes('sent') ? 'text-green-500' : 'text-red-500'}`}>{codeError}</p>
                )}

                <p className="text-gray-400 text-xs mb-6">Code expires in 15 minutes</p>

                <Button
                  onClick={handleVerifyCode}
                  disabled={verifyingCode || verificationCode.join('').length !== 6}
                  className={`w-full py-3 rounded-xl font-medium transition-all mb-3 ${verifyingCode || verificationCode.join('').length !== 6 ? 'bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed' : ''}`}
                >
                  {verifyingCode ? <><Loader2 size={18} className="animate-spin inline mr-2" />Verifying...</> : 'Verify Email'}
                </Button>

                <button onClick={handleResendCode} disabled={resendingCode || resendCooldown > 0} className="text-sm text-gray-500 hover:text-[#FF0000] transition-colors disabled:opacity-50 disabled:hover:text-gray-500">
                  {resendingCode ? 'Sending...' : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Didn't receive the code? Resend"}
                </button>

                <div className="mt-6 pt-4 border-t border-gray-100">
                  <button
                    onClick={() => { setShowVerificationCode(false); setVerificationCode(['', '', '', '', '', '']); setCodeError(''); setStep(1); }}
                    className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Use a different email
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 0: Choose Account Type */}
            {step === 0 && !emailExistsStep && !showVerificationCode && (
              <motion.div key={`step0-${roleCategory || 'choose'}`} custom={1} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3 }}>
                <button onClick={handleBack} className="flex items-center gap-2 text-gray-400 hover:text-gray-600 transition-colors mb-6">
                  <ArrowLeft size={18} /><span className="text-sm">Back</span>
                </button>

                <div className="text-center mb-6">
                  <h2 className="text-3xl font-bold text-gray-900">Join EVNT<span className="text-[#FF0000]">.</span>UZ</h2>
                  <p className="text-gray-500 text-sm mt-2">
                    {!roleCategory ? 'Choose how you want to get started' : roleCategory === 'university' ? 'Select your university role' : roleCategory === 'corporate' ? 'Select your corporate role' : 'Select your role'}
                  </p>
                </div>

                {!roleCategory ? (
                  /* Category choice: University vs Professional */
                  <div className="space-y-4">
                    <button
                      onClick={() => setRoleCategory('university')}
                      className="w-full p-6 rounded-2xl border-2 border-gray-200 bg-gray-50 transition-all duration-300 text-left group hover:border-[#FF0000]/50 hover:bg-red-50/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                          <GraduationCap size={28} className="text-[#FF0000]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xl font-bold text-gray-900">University</h3>
                          <p className="text-gray-500 text-sm leading-relaxed mt-1">Student, Professor, or University Host</p>
                        </div>
                        <ChevronRight size={20} className="text-gray-300 group-hover:text-[#FF0000] transition-colors flex-shrink-0" />
                      </div>
                    </button>

                    <button
                      onClick={() => setRoleCategory('professional')}
                      className="w-full p-6 rounded-2xl border-2 border-gray-200 bg-gray-50 transition-all duration-300 text-left group hover:border-[#FF0000]/50 hover:bg-red-50/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                          <Briefcase size={28} className="text-[#FF0000]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xl font-bold text-gray-900">Professional</h3>
                          <p className="text-gray-500 text-sm leading-relaxed mt-1">Attendee or Event Host / Organizer</p>
                        </div>
                        <ChevronRight size={20} className="text-gray-300 group-hover:text-[#FF0000] transition-colors flex-shrink-0" />
                      </div>
                    </button>

                    <button
                      onClick={() => setRoleCategory('corporate')}
                      className="w-full p-6 rounded-2xl border-2 border-gray-200 bg-gray-50 transition-all duration-300 text-left group hover:border-[#FF0000]/50 hover:bg-red-50/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                          <Building2 size={28} className="text-[#FF0000]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xl font-bold text-gray-900">Corporate</h3>
                          <p className="text-gray-500 text-sm leading-relaxed mt-1">Recruiter or Talent Acquisition</p>
                        </div>
                        <ChevronRight size={20} className="text-gray-300 group-hover:text-[#FF0000] transition-colors flex-shrink-0" />
                      </div>
                    </button>
                  </div>
                ) : (
                  /* Role selection within chosen category */
                  <div className="space-y-3">
                    {(roleCategory === 'university' ? [
                      { type: 'student' as UserType, icon: GraduationCap, title: 'Student', desc: 'Discover university events, connect with peers, and build your academic network' },
                      { type: 'professor' as UserType, icon: Users, title: 'Professor', desc: 'Manage courses, award badges to top students, and create academic events' },
                      { type: 'unihost' as UserType, icon: Building2, title: 'University Host', desc: 'Create and manage university events, engage students, and track participation' },
                    ] : roleCategory === 'corporate' ? [
                      { type: 'recruiter' as UserType, icon: Building2, title: 'Recruiter', desc: 'Discover talent and manage candidate pipelines' },
                    ] : [
                      { type: 'user' as UserType, icon: User, title: 'Attendee', desc: 'Discover events, connect with others, and build your network' },
                      { type: 'host' as UserType, icon: Briefcase, title: 'Host / Organizer', desc: 'Create and manage events, grow your audience' },
                    ]).map(({ type, icon: Icon, title, desc }) => (
                      <button
                        key={type}
                        onClick={() => { setUserType(type); setStep(1); }}
                        className="w-full p-5 rounded-2xl border-2 border-gray-200 bg-gray-50 transition-all duration-300 text-left group hover:border-[#FF0000]/50 hover:bg-red-50/50"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                            <Icon size={24} className="text-[#FF0000]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-bold text-gray-900">{title}</h3>
                            <p className="text-gray-500 text-xs leading-relaxed">{desc}</p>
                          </div>
                          <ChevronRight size={18} className="text-gray-300 group-hover:text-[#FF0000] transition-colors flex-shrink-0" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <div className="text-center text-sm text-gray-500 mt-8">
                  Already have an account?{' '}
                  <button onClick={() => onNavigate('login')} className="text-[#FF0000] hover:underline font-medium">Log in</button>
                </div>
              </motion.div>
            )}

            {/* Step 1: Create Account */}
            {step === 1 && !emailExistsStep && !showVerificationCode && (
              <motion.div key="step1" custom={1} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3 }}>
                <button onClick={handleBack} className="flex items-center gap-2 text-gray-400 hover:text-gray-600 transition-colors mb-6">
                  <ArrowLeft size={18} /><span className="text-sm">Back</span>
                </button>

                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{googleData ? 'Complete Your Profile' : 'Create Account'}</h2>
                  <p className="text-gray-500 text-sm">{googleData ? 'Just a few more details to get started' : 'Join the community'}</p>
                </div>

                {googleData ? (
                  <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleNext(); }}>
                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                      <p className="text-xs text-gray-500 mb-1">Signed in with Google as</p>
                      <p className="font-medium text-gray-900">{googleData.firstName} {googleData.lastName}</p>
                      <p className="text-sm text-gray-600">{googleData.email}</p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Choose a Username *</label>
                      <div className="relative">
                        <input type="text" placeholder="Username" value={formData.username} onChange={(e) => handleUsernameChange(e.target.value)} className={`${inputClass} pr-10`} required />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">{getUsernameIcon()}</div>
                      </div>
                      {usernameMessage && <p className={`text-xs mt-1 ml-1 ${getUsernameColor()}`}>{usernameMessage}</p>}
                      <p className="text-[10px] text-gray-400 mt-1 ml-1">At least 5 characters, cannot start with a digit</p>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
                      <p className="text-xs text-blue-600"><Info size={14} className="inline mr-1" />You can set a password later using "Forgot Password" if you want to log in without Google.</p>
                    </div>
                    <div className="pt-2">
                      <label className="flex items-start gap-3 cursor-pointer group">
                        <div className="relative mt-0.5">
                          <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="sr-only" />
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${acceptedTerms ? 'bg-[#FF0000] border-[#FF0000]' : 'border-gray-300 group-hover:border-gray-400'}`}>
                            {acceptedTerms && <Check size={12} className="text-white" />}
                          </div>
                        </div>
                        <span className="text-sm text-gray-600">
                          I agree to the{' '}
                          <button type="button" onClick={(e) => { e.preventDefault(); setTermsModalTab('terms'); setShowTermsModal(true); }} className="text-[#FF0000] hover:underline">Terms of Use</button>
                          {' '}and{' '}
                          <button type="button" onClick={(e) => { e.preventDefault(); setTermsModalTab('privacy'); setShowTermsModal(true); }} className="text-[#FF0000] hover:underline">Privacy Policy</button>
                          <span className="text-red-500 ml-1">*</span>
                        </span>
                      </label>
                    </div>
                    <Button type="submit" disabled={!isStepValid() || isLoading} className={`w-full py-3 mt-4 rounded-xl font-medium transition-all ${!isStepValid() || isLoading ? 'bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed' : ''}`}>
                      {isLoading ? <><Loader2 size={18} className="animate-spin inline mr-2" />Processing...</> : 'Next Step'}
                    </Button>
                    <button type="button" onClick={() => { setGoogleData(null); setFormData(prev => ({ ...prev, email: '', first_name: '', last_name: '' })); }} className="w-full text-center text-sm text-gray-500 hover:text-gray-700 transition-colors">Use a different account</button>
                  </form>
                ) : (
                  <>
                    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleNext(); }}>
                      <div className="grid grid-cols-2 gap-4">
                        <input type="text" placeholder="First Name *" value={formData.first_name} onChange={(e) => updateFormData('first_name', e.target.value)} className={inputClass} required />
                        <input type="text" placeholder="Last Name *" value={formData.last_name} onChange={(e) => updateFormData('last_name', e.target.value)} className={inputClass} required />
                      </div>

                      <div>
                        <div className="relative">
                          <input type="text" placeholder="Username *" value={formData.username} onChange={(e) => handleUsernameChange(e.target.value)} className={`${inputClass} pr-10`} required />
                          <div className="absolute right-3 top-1/2 -translate-y-1/2">{getUsernameIcon()}</div>
                        </div>
                        {usernameMessage && <p className={`text-xs mt-1 ml-1 ${getUsernameColor()}`}>{usernameMessage}</p>}
                        <p className="text-[10px] text-gray-400 mt-1 ml-1">At least 5 characters, cannot start with a digit</p>
                      </div>

                      <input
                        type="email"
                        placeholder={isUniRole ? "University Email Address *" : "Email Address *"}
                        value={formData.email}
                        onChange={(e) => updateFormData('email', e.target.value)}
                        className={inputClass}
                        required
                      />

                      <div>
                        <div className="relative">
                          <input type={showPassword ? "text" : "password"} placeholder="Password *" value={formData.password} onChange={(e) => updateFormData('password', e.target.value)} className={`${inputClass} pr-10`} required />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        <div className="mt-2 space-y-1">
                          {[
                            { key: 'length', label: 'At least 8 characters' },
                            { key: 'uppercase', label: 'Uppercase letter' },
                            { key: 'lowercase', label: 'Lowercase letter' },
                            { key: 'digit', label: 'Number' },
                            { key: 'symbol', label: 'Special character (!@#$%^&*)' },
                          ].map(({ key, label }) => (
                            <div key={key} className="flex items-center gap-2 text-xs">
                              <div className={`w-1.5 h-1.5 rounded-full ${passwordValidation[key as keyof typeof passwordValidation] ? 'bg-green-500' : 'bg-gray-300'}`} />
                              <span className={passwordValidation[key as keyof typeof passwordValidation] ? 'text-green-500' : 'text-gray-400'}>{label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="relative">
                        <input type={showConfirmPassword ? "text" : "password"} placeholder="Confirm Password *" value={formData.confirmPassword} onChange={(e) => updateFormData('confirmPassword', e.target.value)} className={`${inputClass} pr-10`} required />
                        <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                          {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>

                      {/* Terms */}
                      <div className="space-y-3 pt-2">
                        <div className="flex items-start gap-3">
                          <button type="button" onClick={() => setAcceptedTerms(!acceptedTerms)} className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${acceptedTerms ? 'bg-[#FF0000] border-[#FF0000]' : 'bg-transparent border-gray-300 hover:border-gray-400'}`}>
                            {acceptedTerms && <Check size={12} className="text-white" />}
                          </button>
                          <span className="text-sm text-gray-600">
                            I agree to the{' '}
                            <button type="button" onClick={() => { setTermsModalTab('terms'); setShowTermsModal(true); }} className="text-[#FF0000] hover:text-[#E60000] underline underline-offset-2">Terms of Use</button>
                            {' '}and{' '}
                            <button type="button" onClick={() => { setTermsModalTab('privacy'); setShowTermsModal(true); }} className="text-[#FF0000] hover:text-[#E60000] underline underline-offset-2">Privacy Policy</button>
                            <span className="text-red-500 ml-1">*</span>
                          </span>
                        </div>
                      </div>

                      <Button type="submit" disabled={!isStepValid() || isLoading} className={`w-full py-3 mt-4 rounded-xl font-medium transition-all duration-300 ${!isStepValid() || isLoading ? 'bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed' : ''}`}>
                        {isLoading ? <><Loader2 size={18} className="animate-spin inline mr-2" />Sending verification code...</> : 'Next Step'}
                      </Button>
                    </form>

                    {/* Google OAuth - only for non-uni roles */}
                    {!isUniRole && (
                      <>
                        <div className="flex items-center gap-4 my-6">
                          <div className="flex-1 h-px bg-gray-200"></div>
                          <span className="text-xs text-gray-400 uppercase tracking-widest">or continue with</span>
                          <div className="flex-1 h-px bg-gray-200"></div>
                        </div>
                        <div className="flex justify-center">
                          <div ref={googleButtonRef} className={!googleReady ? 'opacity-50' : ''} />
                          {!googleReady && (
                            <div className="w-full flex items-center justify-center gap-3 border rounded-xl py-3 bg-gray-50 border-gray-200 text-gray-400">
                              <span className="font-medium text-sm">Loading Google...</span>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    <div className="text-center text-sm text-gray-500 mt-6">
                      Already have an account?{' '}
                      <button onClick={() => onNavigate('login')} className="text-[#FF0000] hover:underline font-medium">Log in</button>
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {/* Step 2: Profile Details */}
            {step === 2 && !emailExistsStep && !showVerificationCode && (
              <motion.div key="step2" custom={1} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3 }}>
                {googleData ? (
                  <button onClick={handleBack} className="flex items-center gap-2 text-gray-400 hover:text-gray-600 transition-colors mb-6">
                    <ArrowLeft size={18} /><span className="text-sm">Back</span>
                  </button>
                ) : (
                  <div className="mb-6" />
                )}

                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    {userType === 'host' || userType === 'unihost' ? 'Organization Details' : userType === 'professor' ? 'Professor Profile' : userType === 'student' ? 'Student Profile' : userType === 'recruiter' ? 'Company Details' : 'Your Profile'}
                  </h2>
                  <p className="text-gray-500 text-sm">
                    {userType === 'host' ? 'Tell us about your organization' : userType === 'unihost' ? 'Tell us about your university organization' : userType === 'professor' ? 'Tell us about your university affiliation' : userType === 'student' ? 'Help others know you better' : userType === 'recruiter' ? 'Tell us about your company' : 'Help others know you better'}
                  </p>
                </div>

                <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); handleNext(); }}>
                  {/* University dropdown for uni roles */}
                  {isUniRole && renderUniversityDropdown()}

                  {/* Role/Major - for user and student */}
                  {(userType === 'user' || userType === 'student') && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">
                        {userType === 'student' ? 'Major / Field of Study *' : 'Role / Occupation *'}
                      </label>
                      <div className="relative">
                        {userType === 'student'
                          ? <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                          : <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        }
                        <input
                          type="text"
                          placeholder={userType === 'student' ? "e.g. Computer Science" : "e.g. Product Designer"}
                          value={formData.role}
                          onChange={(e) => updateFormData('role', e.target.value)}
                          className={`${inputClass} pl-10`}
                        />
                      </div>
                    </div>
                  )}

                  {/* Company - for user only */}
                  {userType === 'user' && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Company / Organization</label>
                      <div className="relative">
                        <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input type="text" placeholder="e.g. Tech Solutions Inc." value={formData.company} onChange={(e) => updateFormData('company', e.target.value)} className={`${inputClass} pl-10`} />
                      </div>
                    </div>
                  )}

                  {/* Organization name - for host and unihost */}
                  {(userType === 'host' || userType === 'unihost') && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">
                        {userType === 'unihost' ? 'Organization / Club Name *' : 'Company / Organization Name *'}
                      </label>
                      <div className="relative">
                        {userType === 'unihost'
                          ? <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                          : <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        }
                        <input
                          type="text"
                          placeholder={userType === 'unihost' ? "e.g. Student Council, Debate Club" : "e.g. Tech Events Inc."}
                          value={formData.company_name}
                          onChange={(e) => updateFormData('company_name', e.target.value)}
                          className={`${inputClass} pl-10`}
                        />
                      </div>
                    </div>
                  )}

                  {/* Recruiter fields */}
                  {userType === 'recruiter' && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Company Name *</label>
                        <div className="relative">
                          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                          <input
                            type="text"
                            placeholder="e.g. Tech Corp Inc."
                            value={formData.company_name}
                            onChange={(e) => updateFormData('company_name', e.target.value)}
                            className={`${inputClass} pl-10`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Industry</label>
                        <CustomSelectPicker
                          value={formData.industry}
                          onChange={(value) => updateFormData('industry', value)}
                          placeholder="Select industry"
                          options={[
                            { value: 'Technology', label: 'Technology' },
                            { value: 'Finance', label: 'Finance' },
                            { value: 'Healthcare', label: 'Healthcare' },
                            { value: 'Education', label: 'Education' },
                            { value: 'Consulting', label: 'Consulting' },
                            { value: 'Manufacturing', label: 'Manufacturing' },
                            { value: 'Retail', label: 'Retail' },
                            { value: 'Other', label: 'Other' },
                          ]}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Company Website</label>
                        <input
                          type="url"
                          placeholder="https://example.com"
                          value={formData.company_website}
                          onChange={(e) => updateFormData('company_website', e.target.value)}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Your Role / Title</label>
                        <div className="relative">
                          <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                          <input
                            type="text"
                            placeholder="e.g. Talent Acquisition Manager"
                            value={formData.role}
                            onChange={(e) => updateFormData('role', e.target.value)}
                            className={`${inputClass} pl-10`}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Year of Study - student only */}
                  {userType === 'student' && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Year of Study *</label>
                      <CustomSelectPicker
                        value={formData.year_of_study}
                        onChange={(value) => updateFormData('year_of_study', value)}
                        placeholder="Select your year"
                        options={[
                          { value: '1st Year', label: '1st Year' },
                          { value: '2nd Year', label: '2nd Year' },
                          { value: '3rd Year', label: '3rd Year' },
                          { value: '4th Year', label: '4th Year' },
                          { value: '5th Year', label: '5th Year' },
                          { value: '6th Year', label: '6th Year' },
                          { value: "Master's", label: "Master's" },
                          { value: 'PhD', label: 'PhD' },
                        ]}
                      />
                    </div>
                  )}

                  {/* Location - all roles */}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Location *</label>
                    <LocationAutocomplete
                      value={formData.location}
                      onChange={(location) => updateFormData('location', location)}
                      placeholder="e.g. Tashkent, Uzbekistan"
                    />
                  </div>

                  {/* Organization Description - for host and unihost */}
                  {(userType === 'host' || userType === 'unihost') && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Organization Description *</label>
                      <textarea
                        rows={3}
                        placeholder={userType === 'unihost' ? "Tell students about your organization..." : "Tell attendees about your organization..."}
                        value={formData.company_description}
                        onChange={(e) => updateFormData('company_description', e.target.value)}
                        className={`${inputClass} resize-none`}
                      />
                    </div>
                  )}

                  {/* Verification notices */}
                  {(userType === 'student' || userType === 'professor') && selectedUniversity?.id !== 'other' && (
                    <div className="p-4 rounded-xl bg-yellow-50 border border-yellow-200">
                      <div className="flex items-start gap-3">
                        <Info size={20} className="text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-yellow-700 text-sm font-medium">
                            {userType === 'professor' ? 'Professor Verification Required' : 'Student Verification Required'}
                          </p>
                          <p className="text-gray-500 text-xs mt-1">
                            {userType === 'professor'
                              ? 'Your professor status will be verified by the university admin. Until verified, some features like course management and event creation may be limited.'
                              : 'Your student status will be verified by the university admin. Until verified, some features may be limited.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {userType === 'unihost' && selectedUniversity?.id !== 'other' && (
                    <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
                      <div className="flex items-start gap-3">
                        <Clock size={20} className="text-orange-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-orange-600 text-sm font-medium">Approval Required for Event Creation</p>
                          <p className="text-gray-500 text-xs mt-1">Your account will be created immediately, but you'll need approval from the university admin before you can create events.</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {userType === 'recruiter' && (
                    <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
                      <div className="flex items-start gap-3">
                        <Clock size={20} className="text-orange-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-orange-600 text-sm font-medium">Verification Required</p>
                          <p className="text-gray-500 text-xs mt-1">Corporate accounts require verification by our team. You'll be notified once approved.</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {isUniRole && selectedUniversity?.id === 'other' && (
                    <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                      <div className="flex items-start gap-3">
                        <Info size={20} className="text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-blue-700 text-sm font-medium">Unlisted University</p>
                          <p className="text-gray-500 text-xs mt-1">
                            Since your university is not in our system yet, you'll be registered as an attendee. A platform admin can add your university and upgrade your account later.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="pt-4">
                    <Button type="submit" disabled={!isStepValid()} className={`w-full py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${!isStepValid() ? 'bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed' : ''}`}>
                      Next <ChevronRight size={18} />
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* Step 3: Tell Us About You (skipped for host/unihost) */}
            {step === 3 && !emailExistsStep && !showVerificationCode && (
              <motion.div key="step3" custom={1} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3 }}>
                <button onClick={handleBack} className="flex items-center gap-2 text-gray-400 hover:text-gray-600 transition-colors mb-6">
                  <ArrowLeft size={18} /><span className="text-sm">Back</span>
                </button>

                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Tell Us About You</h2>
                  <p className="text-gray-500 text-sm">Share your interests and experience</p>
                </div>

                <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); handleNext(); }}>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Bio</label>
                    <textarea
                      rows={4}
                      placeholder={isUniRole ? "Tell fellow students a bit about yourself..." : "Tell the community a bit about yourself..."}
                      value={formData.bio}
                      onChange={(e) => updateFormData('bio', e.target.value)}
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Interests</label>
                    <InterestsSelect
                      value={formData.interests}
                      onChange={(interests: string[]) => updateFormData('interests', interests)}
                      placeholder="Search and select your interests..."
                    />
                  </div>

                  <div className="pt-4">
                    <Button type="submit" className="w-full py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2">
                      Skip / Next <ChevronRight size={18} />
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* Step 4: Profile Picture */}
            {step === 4 && !emailExistsStep && !showVerificationCode && (
              <motion.div key="step4" custom={1} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3 }}>
                <button onClick={handleBack} className="flex items-center gap-2 text-gray-400 hover:text-gray-600 transition-colors mb-6">
                  <ArrowLeft size={18} /><span className="text-sm">Back</span>
                </button>

                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    {userType === 'host' || userType === 'unihost' ? 'Organization Logo' : userType === 'recruiter' ? 'Company Logo' : 'Profile Picture'}
                  </h2>
                  <p className="text-gray-500 text-sm">
                    {userType === 'host' || userType === 'unihost'
                      ? 'Add your organization logo to help others recognize you'
                      : userType === 'recruiter'
                      ? 'Add your company logo to build trust with candidates'
                      : 'Add a photo so people can recognize you'}
                  </p>
                </div>

                <form className="space-y-5" onSubmit={handleComplete}>
                  <div className="flex flex-col items-center">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept={AVATAR_CONFIG.ACCEPTED_EXTENSIONS}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const validation = validateAvatarFile(file);
                          if (!validation.valid) { setError(validation.error || 'Invalid file'); return; }
                          setError('');
                          const preview = await createAvatarPreview(file);
                          setImageToCrop(preview);
                          setShowCropModal(true);
                        }
                      }}
                      className="hidden"
                    />

                    <div onClick={() => avatarInputRef.current?.click()} className="relative w-36 h-36 rounded-full cursor-pointer group">
                      {avatarPreview ? (
                        <>
                          <img src={avatarPreview} alt="Avatar preview" className="w-full h-full rounded-full object-cover border-2 border-gray-200 group-hover:border-[#FF0000] transition-all" />
                          <div className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Camera size={28} className="text-white" />
                          </div>
                          <button type="button" onClick={(e) => { e.stopPropagation(); setAvatarFile(null); setAvatarPreview(null); if (avatarInputRef.current) avatarInputRef.current.value = ''; }} className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors">
                            <X size={16} className="text-white" />
                          </button>
                        </>
                      ) : (
                        <div className="w-full h-full rounded-full border-2 border-dashed border-gray-300 group-hover:border-[#FF0000] bg-gray-50 group-hover:bg-red-50/30 transition-all flex flex-col items-center justify-center">
                          <Upload size={28} className="text-gray-400 group-hover:text-[#FF0000] mb-2 transition-colors" />
                          <span className="text-xs text-gray-400 group-hover:text-gray-600 transition-colors">Click to upload</span>
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-gray-400 mt-4 text-center">
                      Max file size: {AVATAR_CONFIG.MAX_SIZE_MB} MB<br />Supported: JPG, PNG, WebP
                    </p>
                    <p className="text-xs text-gray-400 mt-2 text-center">This is optional. You can set or edit later.</p>
                  </div>

                  <div className="pt-4">
                    <Button type="submit" disabled={isLoading || avatarUploading} className={`w-full py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${isLoading || avatarUploading ? 'bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed' : ''}`}>
                      {isLoading || avatarUploading ? 'Completing Profile...' : 'Complete Profile'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Image Crop Modal */}
      {imageToCrop && (
        <ImageCropModal
          isOpen={showCropModal}
          imageSrc={imageToCrop}
          onClose={() => { setShowCropModal(false); setImageToCrop(null); if (avatarInputRef.current) avatarInputRef.current.value = ''; }}
          onCropComplete={(croppedBlob) => {
            const croppedFile = new File([croppedBlob], 'avatar.jpg', { type: 'image/jpeg' });
            setAvatarFile(croppedFile);
            setAvatarPreview(URL.createObjectURL(croppedBlob));
            setShowCropModal(false);
            setImageToCrop(null);
            if (avatarInputRef.current) avatarInputRef.current.value = '';
          }}
        />
      )}

      {/* Terms Modal */}
      <TermsModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        initialTab={termsModalTab}
        userType={userType || 'user'}
      />
    </div>
  );
};
