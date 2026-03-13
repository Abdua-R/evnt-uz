/**
 * EditEvent - Wrapper component for editing events
 * Fetches event data and passes it to CreateEvent in edit mode
 */
import React, { useEffect, useState } from 'react';
import { CreateEvent } from './CreateEvent';
import { PageType, EventItem } from '../../../types';
import eventService from '../../../services/eventService';
import { Loader2, AlertCircle } from 'lucide-react';

interface EditEventProps {
  onNavigate: (page: PageType, data?: any) => void;
  eventId?: string | number;
}

export const EditEvent: React.FC<EditEventProps> = ({ onNavigate, eventId }) => {
  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvent = async () => {
      if (!eventId) {
        setError('No event ID provided');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const eventData = await eventService.getEvent(eventId);
        setEvent(eventData);
      } catch (err: any) {
        console.error('[EditEvent] Failed to fetch event:', err);
        setError(err.message || 'Failed to load event');
      } finally {
        setIsLoading(false);
      }
    };

    fetchEvent();
  }, [eventId]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-brand-pink animate-spin" />
          <p className="text-gray-500 text-sm">Loading event...</p>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center px-4">
          <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-400" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900">Failed to load event</h2>
          <p className="text-gray-500 text-sm max-w-md">{error || 'Event not found'}</p>
          <button
            onClick={() => onNavigate('myevents')}
            className="mt-4 px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl transition-colors"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  return <CreateEvent onNavigate={onNavigate} editEvent={event} />;
};

export default EditEvent;
