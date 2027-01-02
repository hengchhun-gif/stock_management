import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import api from './axios'

export function connectDashboard() {
    const secure = (import.meta.env.VITE_REVERB_SCHEME ?? location.protocol.slice(0, -1)) === 'https'
    const port = Number(import.meta.env.VITE_REVERB_PORT || (secure ? 443 : 8080))
    return new Echo({
        broadcaster: 'reverb',
        Pusher,
        key: import.meta.env.VITE_REVERB_APP_KEY,
        wsHost: import.meta.env.VITE_REVERB_HOST || location.hostname,
        wsPort: port,
        wssPort: port,
        forceTLS: secure,
        enabledTransports: ['ws', 'wss'],
        disableStats: true,
        authorizer: channel => ({
            authorize(socketId, callback) {
                api.post('/broadcasting/auth', { socket_id: socketId, channel_name: channel.name })
                    .then(({ data }) => callback(null, data), error => callback(error, null))
            },
        }),
    })
}
