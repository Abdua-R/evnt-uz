/**
 * Connection service
 * Handles user connections and connection requests
 */

import { api } from './api';
import { Connection, ConnectionRequest, User } from '../types';
import { mapUserResponse, UserResponse } from './authService';

export interface ConnectionResponse {
  id: number;
  requester_id: number;
  receiver_id: number;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  requester?: UserResponse;
  receiver?: UserResponse;
}

/**
 * Map backend connection response to frontend Connection
 */
const mapConnectionResponse = (conn: ConnectionResponse, currentUserId: number): Connection => {
  // Determine which user is the "other" user
  const otherUser = conn.requester_id === currentUserId ? conn.receiver : conn.requester;

  return {
    id: conn.id,
    otherId: otherUser?.id || 0,
    user: otherUser ? mapUserResponse(otherUser) : {} as User,
    connectedAt: conn.created_at,
  };
};

/**
 * Map backend connection response to frontend ConnectionRequest
 */
const mapConnectionRequestResponse = (conn: ConnectionResponse): ConnectionRequest => {
  return {
    id: conn.id,
    fromUserId: conn.requester_id,
    fromUser: conn.requester ? mapUserResponse(conn.requester) : {} as User,
    toUserId: conn.receiver_id,
    toUser: conn.receiver ? mapUserResponse(conn.receiver) : {} as User,
    status: conn.status,
    createdAt: conn.created_at,
  };
};

const connectionService = {
  /**
   * Get all connections for current user
   */
  async getConnections(): Promise<Connection[]> {
    const response: any = await api.get('/connections');
    // Backend returns {success: true, data: [...], meta: {...}}
    // Data is an array of connected users (not connection objects)
    return response.data.map((user: any) => ({
      id: user.id, // Use user ID as connection ID for now
      otherId: user.id,
      user: mapUserResponse(user),
      connectedAt: new Date().toISOString(), // Backend doesn't return this in the list
    }));
  },

  /**
   * Get pending connection requests (received by current user)
   */
  async getConnectionRequests(): Promise<ConnectionRequest[]> {
    const response: any = await api.get('/connections/requests');
    // Backend returns {success: true, data: [...], meta: {...}}
    // Note: receiver is always the current user, so it's not included in the response
    return response.data.map((req: any) => ({
      id: req.id,
      fromUserId: req.sender.id,
      fromUser: mapUserResponse(req.sender),
      toUserId: '', // Receiver is current user - we don't need this for requests we received
      toUser: {} as User, // Not needed for received requests
      status: req.status,
      createdAt: req.created_at,
    }));
  },

  /**
   * Get sent connection requests (sent by current user)
   */
  async getSentConnectionRequests(): Promise<ConnectionRequest[]> {
    const response: any = await api.get('/connections/sent');
    // Backend returns {success: true, data: [...], meta: {...}}
    // Note: sender is always the current user, backend only returns receiver
    return response.data.map((req: any) => ({
      id: req.id,
      fromUserId: '', // Current user - not returned by backend
      fromUser: {} as User,
      toUserId: req.receiver.id,
      toUser: mapUserResponse(req.receiver),
      status: req.status,
      createdAt: req.created_at,
    }));
  },

  /**
   * Send connection request to user
   */
  async sendConnectionRequest(userId: number | string): Promise<ConnectionRequest> {
    const response: any = await api.post(`/users/${userId}/connect`);
    // Backend returns {success: true, data: {id, sender_id, receiver_id, status, created_at, updated_at}}
    // Note: Backend returns IDs only, not full user objects
    const conn = response.data;
    return {
      id: conn.id,
      fromUserId: conn.sender_id,
      fromUser: {} as User, // Not provided by backend
      toUserId: conn.receiver_id,
      toUser: {} as User, // Not provided by backend
      status: conn.status,
      createdAt: conn.created_at,
    };
  },

  /**
   * Accept connection request
   */
  async acceptConnection(connectionId: number | string): Promise<Connection> {
    const response: any = await api.put(`/connections/${connectionId}/accept`);
    // Backend returns {success: true, data: {id, sender_id, receiver_id, status, created_at, updated_at}}
    // Note: Backend returns IDs only, not full user objects
    const conn = response.data;
    return {
      id: conn.id,
      otherId: conn.sender_id, // The other user (sender of the request)
      user: {} as User, // Not provided by backend - will be fetched separately
      connectedAt: conn.created_at,
    };
  },

  /**
   * Reject connection request
   */
  async rejectConnection(connectionId: number | string): Promise<void> {
    await api.delete(`/connections/${connectionId}/reject`);
  },

  /**
   * Cancel/delete connection - remove existing connection with a user
   */
  async deleteConnection(userId: number | string): Promise<void> {
    await api.delete(`/connections/users/${userId}`);
  },

  /**
   * Get connection status with a specific user
   */
  async getConnectionStatus(userId: number | string): Promise<'none' | 'pending' | 'connected'> {
    try {
      const response: any = await api.get(`/connections/status/${userId}`);
      // Backend returns {status: 'connected' | 'pending_sent' | 'pending_received' | null}
      const status = response.status;

      if (status === 'connected') return 'connected';
      if (status === 'pending_sent' || status === 'pending_received') return 'pending';

      return 'none';
    } catch (error) {
      return 'none';
    }
  },
};

export default connectionService;
export { mapConnectionResponse, mapConnectionRequestResponse };
