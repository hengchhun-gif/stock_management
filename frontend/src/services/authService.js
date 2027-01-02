import api, {
    setAccessToken,
    clearAccessToken,
} from '../api/axios';

const authService = {
    updateProfile: async data => (await api.post('/me', data)).data.user,
    photo: async () => (await api.get('/me/photo', { responseType: 'blob' })).data,
    changePassword: data => api.patch('/me/password', data),

    register: async data => (await api.post('/register', data)).data,
    login: async (credentials, verifying = false) => {

        const response = await api.post(
            verifying ? '/register/verify' : '/login',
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
