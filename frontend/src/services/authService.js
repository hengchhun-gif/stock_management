import api, {
    setAccessToken,
    clearAccessToken,
} from '../api/axios';

const authService = {

    login: async (credentials) => {

        const response = await api.post(
            '/login',
            credentials
        );

        setAccessToken(response.data.token);

        return response.data;
    },

    me: async () => {

        const response = await api.get('/me');

        return response.data;
    },

    logout: async () => {

        try {

            const response = await api.post('/logout');

            return response.data;

        } finally {

            clearAccessToken();

        }
    },

};

export default authService;