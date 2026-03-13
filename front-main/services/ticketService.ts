/**
 * Ticket service
 * Handles all ticket and QR code related API calls
 */

import { api } from './api';
import { Ticket, TicketVerification } from '../types';

export interface TicketsResponse {
  tickets: Ticket[];
  total: number;
}

export interface QRCodeResponse {
  qr_code: string;
  verify_url: string;
}

export interface CheckInResponse {
  success: boolean;
  message: string;
  registration_id: string;
  attendee_name: string;
  checked_in_at: string;
}

export interface EventAttendeesResponse {
  event_id: string;
  event_title: string;
  attendees: {
    registration_id: string;
    user_id: string;
    name: string;
    email: string;
    ticket_type?: string;
    registered_at: string;
    is_attended: boolean;
    attended_at?: string;
    qr_verify_url: string;
  }[];
  total: number;
  attended: number;
  pending: number;
  attendance_rate: number;
}

class TicketService {
  /**
   * Get all tickets for the current user
   */
  async getMyTickets(): Promise<TicketsResponse> {
    return api.get<TicketsResponse>('/tickets/my-tickets');
  }

  /**
   * Get a specific ticket by registration ID
   */
  async getTicket(registrationId: string): Promise<Ticket> {
    return api.get<Ticket>(`/tickets/${registrationId}`);
  }

  /**
   * Get QR code for a ticket as base64
   */
  async getTicketQRCode(registrationId: string): Promise<QRCodeResponse> {
    return api.get<QRCodeResponse>(`/tickets/${registrationId}/qr?format=base64`);
  }

  /**
   * Verify a ticket (for QR scanning)
   * No auth required - returns ticket validity and info
   */
  async verifyTicket(registrationId: string): Promise<TicketVerification> {
    return api.get<TicketVerification>(`/tickets/verify/${registrationId}`);
  }

  /**
   * Check in an attendee (organizers only)
   */
  async checkInAttendee(registrationId: string): Promise<CheckInResponse> {
    return api.post<CheckInResponse>(`/tickets/verify/${registrationId}/check-in`);
  }

  /**
   * Get attendees for an event (for check-in management)
   */
  async getEventAttendees(
    eventId: string,
    statusFilter?: 'all' | 'pending' | 'attended',
    search?: string
  ): Promise<EventAttendeesResponse> {
    const params = new URLSearchParams();
    if (statusFilter) params.append('status_filter', statusFilter);
    if (search) params.append('search', search);
    const query = params.toString() ? `?${params.toString()}` : '';
    return api.get<EventAttendeesResponse>(`/tickets/event/${eventId}/attendees${query}`);
  }
}

const ticketService = new TicketService();
export default ticketService;
