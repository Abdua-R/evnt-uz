import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  XCircle,
  Calendar,
  MapPin,
  User,
  Mail,
  Ticket,
  AlertCircle,
  Loader,
} from 'lucide-react';
import { PageType, TicketVerification } from '../../../types';
import ticketService from '../../../services/ticketService';
import { useAuth } from '../../../context/AuthContext';

interface TicketVerifyProps {
  onNavigate: (page: PageType, data?: any) => void;
  registrationId?: string;
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const TicketVerify: React.FC<TicketVerifyProps> = ({ onNavigate, registrationId }) => {
  const { isAuthenticated, isHost, isAdmin, isUniAdmin, isSuperAdmin } = useAuth();
  const [verification, setVerification] = useState<TicketVerification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInSuccess, setCheckInSuccess] = useState(false);

  const canCheckIn = isAuthenticated && (isHost || isAdmin || isUniAdmin || isSuperAdmin);

  useEffect(() => {
    if (registrationId) {
      verifyTicket();
    } else {
      setError('No ticket ID provided');
      setLoading(false);
    }
  }, [registrationId]);

  const verifyTicket = async () => {
    if (!registrationId) return;

    try {
      setLoading(true);
      setError(null);
      const result = await ticketService.verifyTicket(registrationId);
      setVerification(result);
    } catch (err: any) {
      setError(err.message || 'Failed to verify ticket');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    if (!registrationId || !verification?.can_check_in) return;

    try {
      setCheckingIn(true);
      await ticketService.checkInAttendee(registrationId);
      setCheckInSuccess(true);
      // Refresh verification data
      await verifyTicket();
    } catch (err: any) {
      setError(err.message || 'Failed to check in');
    } finally {
      setCheckingIn(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-24 pb-12 px-4">
        <div className="max-w-md mx-auto">
          <div className="flex flex-col items-center justify-center h-64">
            <Loader className="w-12 h-12 text-brand-pink animate-spin mb-4" />
            <p className="text-gray-500">Verifying ticket...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error && !verification) {
    return (
      <div className="min-h-screen pt-24 pb-12 px-4">
        <div className="max-w-md mx-auto">
          <div className="bg-white border border-red-500/30 rounded-2xl p-8 text-center shadow-lg">
            <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Invalid Ticket</h2>
            <p className="text-red-500 mb-6">{error}</p>
            <button
              onClick={() => onNavigate('allevents')}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Browse Events
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!verification) return null;

  const isValid = verification.valid;
  const isCheckedIn = verification.is_attended;

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <div className="max-w-md mx-auto">
        <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-lg">
          {/* Status Header */}
          <div
            className={`p-6 ${
              !isValid
                ? 'bg-red-500/20'
                : isCheckedIn
                ? 'bg-green-500/20'
                : 'bg-blue-500/20'
            }`}
          >
            <div className="flex items-center justify-center gap-3">
              {!isValid ? (
                <XCircle className="w-12 h-12 text-red-500" />
              ) : isCheckedIn ? (
                <CheckCircle className="w-12 h-12 text-green-500" />
              ) : (
                <Ticket className="w-12 h-12 text-blue-500" />
              )}
              <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900">
                  {!isValid ? 'Invalid Ticket' : isCheckedIn ? 'Checked In' : 'Valid Ticket'}
                </h2>
                <p className={`text-sm ${!isValid ? 'text-red-600' : isCheckedIn ? 'text-green-600' : 'text-blue-600'}`}>
                  {verification.message}
                </p>
              </div>
            </div>
          </div>

          {/* Ticket Details */}
          <div className="p-6 space-y-4">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              {verification.event_title}
            </h3>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-gray-700">
                <Calendar className="w-5 h-5 text-gray-400" />
                <span>{formatDate(verification.event_date)}</span>
              </div>

              <div className="flex items-center gap-3 text-gray-700">
                <MapPin className="w-5 h-5 text-gray-400" />
                <span>{verification.event_location}</span>
              </div>

              <div className="flex items-center gap-3 text-gray-700">
                <User className="w-5 h-5 text-gray-400" />
                <span>{verification.attendee_name}</span>
              </div>

              <div className="flex items-center gap-3 text-gray-700">
                <Mail className="w-5 h-5 text-gray-400" />
                <span>{verification.attendee_email}</span>
              </div>

              {verification.ticket_type && (
                <div className="flex items-center gap-3">
                  <Ticket className="w-5 h-5 text-gray-500" />
                  <span className="px-3 py-1 bg-brand-pink/20 text-brand-pink rounded-full capitalize">
                    {verification.ticket_type}
                  </span>
                </div>
              )}

              {verification.attended_at && (
                <div className="flex items-center gap-3 text-green-400">
                  <CheckCircle className="w-5 h-5" />
                  <span>Checked in at {formatDate(verification.attended_at)}</span>
                </div>
              )}
            </div>

            {/* Check-in Button (for organizers) */}
            {canCheckIn && verification.can_check_in && !checkInSuccess && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={handleCheckIn}
                  disabled={checkingIn}
                  className="w-full py-4 bg-green-500 text-white font-semibold rounded-xl hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {checkingIn ? (
                    <>
                      <Loader className="w-5 h-5 animate-spin" />
                      Checking In...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      Check In Attendee
                    </>
                  )}
                </button>
              </div>
            )}

            {checkInSuccess && (
              <div className="mt-6 p-4 bg-green-500/20 border border-green-500/30 rounded-xl text-center">
                <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="text-green-400 font-semibold">Check-in Successful!</p>
              </div>
            )}

            {!canCheckIn && verification.can_check_in && (
              <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                  <p className="text-yellow-400 text-sm">
                    Only event organizers can check in attendees. Please show this screen to the event staff.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => onNavigate('eventdetail', { eventId: verification.event_id, redirectTo: 'ticketverify', redirectData: {} })}
                className="flex-1 py-3 bg-brand-pink text-white rounded-lg hover:bg-brand-pink/80 transition-colors"
              >
                View Event
              </button>
              <button
                onClick={() => onNavigate('allevents')}
                className="flex-1 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Browse Events
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
