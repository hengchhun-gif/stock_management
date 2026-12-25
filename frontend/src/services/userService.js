import api from '../api/axios';

const userService = {

    getAll: async (params = {}) => {

        const response = await api.get('/users', {
            params,
        });

        return response.data;
    },

    getById: async (id) => {

        const response = await api.get(`/users/${id}`);

        return response.data;
    },

    create: async (data) => {

        const response = await api.post('/users', data);

        return response.data;
    },

    update: async (id, data) => {

        const response = await api.put(`/users/${id}`, data);

        return response.data;
    },

    resetPassword: async (id, data) => {

        const response = await api.patch(
            `/users/${id}/password`,
            data
        );

        return response.data;
    },

    getPermissions: async (id) => {

        const response = await api.get(
            `/users/${id}/permissions`
        );

        return response.data;
    },

    updatePermissions: async (id, permissions) => {

        const response = await api.put(
            `/users/${id}/permissions`,
            { permissions }
        );

        return response.data;
    },

};

export default userService;