import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Bell, LogOut, User, Menu, X, Plus } from 'lucide-react';
import { PageType } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { getAvatarUrl } from '../../services/avatarService';

interface HeaderProps {
  onNavigate?: (page: PageType, data?: any) => void;
  currentPage?: PageType;
}

const NAV_ITEMS: Array<{ label: string; page: PageType | null; disabled?: boolean }> = [
  { label: 'Events', page: 'allevents' as PageType },
  { label: 'About Us', page: 'aboutus' as PageType },
  { label: 'Contact Us', page: 'contactus' as PageType }
];

export const Header: React.FC<HeaderProps> = ({ onNavigate, currentPage = 'home' }) => {
  const { isAuthenticated, isHost, isAdmin, isUniAdmin, isSuperAdmin, isProfessor, isRecruiter, user, unreadNotificationsCount, logout, createdEvents } = useAuth();
  const hasCreatedEvents = createdEvents.length > 0;
  const [isOpen, setIsOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const lastScrollY = useRef(0);
  const dirChangeY = useRef(0);
  const lastDirection = useRef<'up' | 'down'>('down');
  const isHiddenRef = useRef(false);

  /* Smart Scroll Logic — Instagram-style with threshold */
  useEffect(() => {
    const isAuthPage = ['login', 'signup'].includes(currentPage || '');
    if (isAuthPage) {
      setIsHidden(false);
      isHiddenRef.current = false;
      return;
    }

    const HIDE_THRESHOLD = 15;
    const SHOW_THRESHOLD = 40;

    const handleScroll = () => {
      if (isAuthenticated && window.innerWidth >= 768) {
        if (isHiddenRef.current) {
          isHiddenRef.current = false;
          setIsHidden(false);
        }
        return;
      }

      const currentScrollY = window.scrollY;
      const direction: 'up' | 'down' = currentScrollY > lastScrollY.current ? 'down' : 'up';

      // Detect direction change — record where the turn happened
      if (direction !== lastDirection.current) {
        dirChangeY.current = lastScrollY.current;
        lastDirection.current = direction;
      }

      if (direction === 'down' && !isHiddenRef.current) {
        if (currentScrollY - dirChangeY.current > HIDE_THRESHOLD && currentScrollY > 60) {
          isHiddenRef.current = true;
          setIsHidden(true);
        }
      } else if (direction === 'up' && isHiddenRef.current) {
        if (dirChangeY.current - currentScrollY > SHOW_THRESHOLD) {
          isHiddenRef.current = false;
          setIsHidden(false);
        }
      }

      if (currentScrollY <= 10) {
        isHiddenRef.current = false;
        setIsHidden(false);
      }

      lastScrollY.current = currentScrollY;
    };

    const handleResize = () => {
      if (isAuthenticated && window.innerWidth >= 768) {
        setIsHidden(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    requestAnimationFrame(() => {
      handleScroll();
    });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [isAuthenticated, currentPage]);

  const handleNavClick = (page: PageType) => {
    if (onNavigate) {
      onNavigate(page);
    }
  };

  const handleLogout = () => {
    logout();
    window.history.replaceState({}, '', '/allevents');
    window.location.reload();
  };

  // Determine header positioning based on page
  const isAuthPage = ['login', 'signup'].includes(currentPage || '');
  const positionClass = isAuthPage ? 'absolute' : 'fixed';

  return (
    <header
      className={`${positionClass} left-0 w-full z-50 transition-transform duration-300 ease-in-out bg-black border-b border-white/10 ${isHidden ? '-translate-y-full' : 'translate-y-0'}`}
    >
      <div className={`flex justify-between items-center ${isAuthenticated
        ? 'px-4 py-3'
        : 'max-w-[1500px] mx-auto px-6 lg:px-12 py-4'
        }`}>
        <div className="cursor-pointer" onClick={() => handleNavClick(isAuthenticated ? (isSuperAdmin ? 'superadmindashboard' : isUniAdmin ? 'uniadmindashboard' : isAdmin ? 'admindashboard' : isRecruiter ? 'recruiterdashboard' : (isHost ? 'dashboard' : 'allevents')) : 'home')}>
          <span className={`text-2xl font-bold tracking-tighter text-white`}>
            EVNT<span className="text-[#FF0000]">.</span>UZ
          </span>
        </div>

        {/* Navigation - only for non-authenticated users */}
        {!isAuthenticated && (
          <nav className="desktop-nav hidden items-center space-x-12">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                onClick={() => !item.disabled && item.page && handleNavClick(item.page)}
                className={`nav-item relative text-xs font-bold uppercase tracking-[0.2em] pb-1 text-white ${item.disabled ? 'opacity-50 cursor-default' : ''} ${!item.disabled && currentPage === item.page ? 'active' : ''}`}
              >
                {item.label}
                <span className="nav-underline"></span>
              </button>
            ))}
          </nav>
        )}

        <div className="flex items-center space-x-4">
          {isAuthenticated ? (
            <>
              {/* Create Button - Only for hosts */}
              {(isHost || hasCreatedEvents) && (
                <button
                  onClick={() => handleNavClick('createselection')}
                  className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
                  title="Create"
                >
                  <Plus size={20} className="text-gray-500" />
                </button>
              )}

              {/* Notifications - visible on both desktop and mobile */}
              <div className="relative">
                <button
                  onClick={() => handleNavClick('notifications')}
                  className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
                >
                  <Bell size={20} className={currentPage === 'notifications' ? 'text-[#FF0000]' : 'text-gray-500'} />
                </button>
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-0 right-0 w-5 h-5 rounded-full bg-[#FF0000] text-white text-[11px] flex items-center justify-center font-semibold pointer-events-none">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </div>

              {/* Avatar only - no dropdown, navigates to profile (desktop only) */}
              <button
                onClick={() => handleNavClick('profile')}
                className="hidden md:block p-1 rounded-full hover:bg-white/10 transition-colors"
              >
                {isSuperAdmin ? (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
                    <span className="text-sm font-bold text-white">S</span>
                  </div>
                ) : isUniAdmin ? (
                  <img
                    src={getAvatarUrl(user?.profile_picture, user?.name || 'User')}
                    alt={user?.name}
                    className="w-8 h-8 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : isAdmin ? (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FF0000] to-[#FF6B6B] flex items-center justify-center">
                    <span className="text-sm font-bold text-white">A</span>
                  </div>
                ) : (
                  <img
                    src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=random`}
                    alt={user?.name}
                    className="w-8 h-8 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                )}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => handleNavClick('login')}
                className={`nav-item relative desktop-nav hidden items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] pb-1 text-white ${currentPage === 'login' ? 'active' : ''}`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
                </svg>
                Login
                <span className="nav-underline"></span>
              </button>

              <button
                onClick={() => handleNavClick('signup')}
                className="header-getstarted-btn group relative desktop-nav hidden items-center gap-2 px-5 py-2 rounded-full border-2 border-white text-white text-xs font-bold uppercase tracking-widest transition-all duration-200 ease-in hover:border-[#FF0000] hover:bg-[#FF0000] hover:text-white hover:shadow-[0_0_20px_3px_rgba(255,0,0,0.6)]"
              >
                <span className="btn-shine-overlay absolute inset-0 rounded-full overflow-hidden pointer-events-none"></span>
                <span className="relative z-10">Get Started</span>
                <svg
                  fill="currentColor"
                  viewBox="0 0 24 24"
                  className="w-5 h-5 relative z-10"
                >
                  <path
                    clipRule="evenodd"
                    d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zm4.28 10.28a.75.75 0 000-1.06l-3-3a.75.75 0 10-1.06 1.06l1.72 1.72H8.25a.75.75 0 000 1.5h5.69l-1.72 1.72a.75.75 0 101.06 1.06l3-3z"
                    fillRule="evenodd"
                  />
                </svg>
              </button>
            </>
          )}

        </div>

        {/* Mobile Menu Button - Only for non-authenticated users */}
        {!isAuthenticated && (
          <button
            className="mobile-menu-trigger text-white p-2 z-50 relative hidden"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        )}
      </div>

      {/* Mobile Menu Overlay - Only for non-authenticated users */}
      {!isAuthenticated && createPortal(
        <>
          {/* Overlay */}
          <div
            className={`fixed inset-0 bg-black/90 backdrop-blur-sm z-[60] transition-opacity duration-300 mobile-menu-trigger ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            onClick={() => setIsOpen(false)}
          />

          {/* Drawer */}
          <div
            className={`fixed top-0 right-0 h-full w-[60%] max-w-sm bg-black border-l border-white/10 z-[70] transform transition-transform duration-300 ease-out mobile-menu-trigger ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
          >
            {/* Close Button Inside Drawer */}
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-6 right-6 text-white p-2 hover:bg-white/10 rounded-full transition-colors"
            >
              <X size={24} />
            </button>

            <div className="flex flex-col h-full pt-24 px-8 pb-8">
              <nav className="flex flex-col space-y-8">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => {
                      if (!item.disabled && item.page) {
                        handleNavClick(item.page);
                        setIsOpen(false);
                      }
                    }}
                    className={`text-left text-lg font-bold uppercase tracking-wider text-white ${item.disabled ? 'opacity-50' : ''} ${!item.disabled && currentPage === item.page ? 'text-[#FF0000]' : ''}`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>

              <div className="mt-auto flex flex-col gap-4">
                <button
                  onClick={() => {
                    handleNavClick('login');
                    setIsOpen(false);
                  }}
                  className="w-full py-3 rounded-xl border border-white text-white font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors text-sm"
                >
                  Log In
                </button>
                <button
                  onClick={() => {
                    handleNavClick('signup');
                    setIsOpen(false);
                  }}
                  className="w-full py-3 rounded-xl bg-[#FF0000] text-white font-bold uppercase tracking-widest hover:bg-red-600 transition-colors text-sm"
                >
                  Sign Up
                </button>
              </div>
            </div>
          </div>
        </>,
        document.body
      )}

      <style>{`
        /* Show desktop nav only above 900px */
        @media (min-width: 900px) {
          .desktop-nav {
            display: flex !important;
          }
          .mobile-menu-trigger {
            display: none !important;
          }
        }

        /* Hide desktop nav below 900px */
        @media (max-width: 899px) {
          .desktop-nav {
            display: none !important;
          }
          .mobile-menu-trigger {
            display: block !important;
          }
        }

        .nav-underline {
          position: absolute;
          bottom: 0;
          left: 0;
          width: 0;
          height: 2px;
          background-color: #FF0000;
          transition: width 0.3s ease-out;
        }
        .nav-item:hover .nav-underline {
          width: 100%;
        }
        .nav-item.active .nav-underline {
          width: 100%;
        }
        .nav-item.active {
          color: #FF0000 !important;
        }
        .header-getstarted-btn .btn-shine-overlay::before {
          content: '';
          display: block;
          width: 0px;
          height: 86%;
          position: absolute;
          top: 7%;
          left: 0%;
          opacity: 0;
          background: #fff;
          box-shadow: 0 0 50px 30px #fff;
          transform: skewX(-20deg);
        }
        .header-getstarted-btn:hover .btn-shine-overlay::before {
          animation: header-btn-shine 0.5s 0s linear;
        }
        @keyframes header-btn-shine {
          from {
            opacity: 0;
            left: 0%;
          }
          50% {
            opacity: 1;
          }
          to {
            opacity: 0;
            left: 100%;
          }
        }
      `}</style>
    </header>
  );
};
