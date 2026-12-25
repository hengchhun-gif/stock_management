import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,

    headers: {
        Accept: 'application/json',
    },

    timeout: 15000,
});

let accessToken = null;

export const setAccessToken = (token) => {
    accessToken = token;
};

export const clearAccessToken = () => {
    accessToken = null;
};

// Request interceptor
api.interceptors.request.use(
    (config) => {

        if (accessToken) {
            config.headers.Authorization =
                `Bearer ${accessToken}`;
        }

        return config;
    },

    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor
api.interceptors.response.use(
    (response) => {
        return response;
    },

    (error) => {

        if (error.response?.status === 401) {
            clearAccessToken();

            window.dispatchEvent(
                new Event('auth:unauthorized')
            );
        }

        return Promise.reject(error);
    }
);

export default api;