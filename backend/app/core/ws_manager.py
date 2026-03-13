"""
WebSocket connection manager for real-time session invalidation.
Tracks active WebSocket connections per user_id (and optionally session_id)
and allows broadcasting messages (e.g. force_logout) to all or specific devices.
"""

from fastapi import WebSocket
from collections import defaultdict
from typing import Optional


class ConnectionManager:
    def __init__(self):
        # user_id (str) -> set of (session_id | None, WebSocket)
        self.active_connections: dict[str, set[tuple[Optional[str], WebSocket]]] = defaultdict(set)

    def register(self, user_id: str, websocket: WebSocket, session_id: Optional[str] = None):
        """Register an already-accepted WebSocket connection."""
        self.active_connections[user_id].add((session_id, websocket))

    def disconnect(self, user_id: str, websocket: WebSocket):
        conns = self.active_connections.get(user_id, set())
        to_remove = [entry for entry in conns if entry[1] is websocket]
        for entry in to_remove:
            conns.discard(entry)
        if not conns:
            self.active_connections.pop(user_id, None)

    async def send_to_user(self, user_id: str, message: dict):
        """Send a JSON message to ALL connections of a specific user."""
        connections = list(self.active_connections.get(user_id, set()))
        for sid, ws in connections:
            try:
                await ws.send_json(message)
            except Exception:
                self.active_connections[user_id].discard((sid, ws))

    async def send_to_session(self, user_id: str, session_id: str, message: dict):
        """Send a JSON message to the specific session of a user."""
        connections = list(self.active_connections.get(user_id, set()))
        for sid, ws in connections:
            if sid == session_id:
                try:
                    await ws.send_json(message)
                except Exception:
                    self.active_connections[user_id].discard((sid, ws))

    async def send_to_sessions(self, user_id: str, session_ids: list[str], message: dict):
        """Send a JSON message to multiple specific sessions."""
        sid_set = set(session_ids)
        connections = list(self.active_connections.get(user_id, set()))
        for sid, ws in connections:
            if sid in sid_set:
                try:
                    await ws.send_json(message)
                except Exception:
                    self.active_connections[user_id].discard((sid, ws))


# Singleton — import this instance everywhere
ws_manager = ConnectionManager()
