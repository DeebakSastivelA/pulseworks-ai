import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:3000";

export const connectSocket = (token) =>
    io(SOCKET_URL, {
    auth: { token },
    });