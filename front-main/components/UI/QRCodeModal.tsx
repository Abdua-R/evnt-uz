import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, QrCode, Download, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import userService from '../../services/userService';

interface QRCodeModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({ isOpen, onClose }) => {
    const { user } = useAuth();
    const [profileQRCode, setProfileQRCode] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (isOpen && !profileQRCode) {
            loadProfileQR();
        }
    }, [isOpen]);

    // Scroll lock
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    // Close on Escape
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        if (isOpen) document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, onClose]);

    const loadProfileQR = async () => {
        setIsLoading(true);
        try {
            const response = await userService.getProfileQRCode();
            setProfileQRCode(response.qr_code);
        } catch (error) {
            console.error('Failed to load profile QR code:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const downloadProfileQR = () => {
        if (!profileQRCode) return;
        const link = document.createElement('a');
        link.href = profileQRCode;
        link.download = `profile-qr-${user?.name?.replace(/\s+/g, '-').toLowerCase() || 'user'}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="relative w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Close Button */}
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <X size={20} />
                        </button>

                        {/* Header */}
                        <div className="text-center mb-6 mt-2">
                            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
                                <QrCode size={24} />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900">My QR Code</h3>
                            <p className="text-sm text-gray-500 mt-1">
                                Scan to view profile
                            </p>
                        </div>

                        {/* QR Code Content */}
                        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 mb-6 flex flex-col items-center justify-center min-h-[250px]">
                            {isLoading ? (
                                <div className="flex flex-col items-center gap-3 text-gray-400">
                                    <Loader2 size={32} className="animate-spin text-red-500" />
                                    <span className="text-sm">Generating QR Code...</span>
                                </div>
                            ) : profileQRCode ? (
                                <motion.img
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    src={profileQRCode}
                                    alt="Profile QR Code"
                                    className="w-48 h-48 object-contain mix-blend-multiply"
                                />
                            ) : (
                                <div className="text-center text-gray-400">
                                    <p>Failed to load QR code</p>
                                    <button onClick={loadProfileQR} className="text-red-600 text-sm mt-2 hover:underline">Retry</button>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <button
                            onClick={downloadProfileQR}
                            disabled={!profileQRCode || isLoading}
                            className="w-full py-3 rounded-xl bg-[#FF0000] text-white font-medium hover:bg-[#FF0000]/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Download size={18} />
                            Download Image
                        </button>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
