import api from '../api/axios';

const productService = {
    getCatalog: async params => (await api.get('/catalog', { params })).data,

    getAll: async (params = {}) => {

        const response = await api.get('/products', {
            params,
        });

        return response.data;
    },

    getById: async (id) => {

        const response = await api.get(`/products/${id}`);

        return response.data;
    },

    create: async (data) => {

        const response = await api.post('/products', data);

        return response.data;
    },

    update: async (id, data) => {

        const response = await api.put(`/products/${id}`, data);

        return response.data;
    },

    remove: async (id) => {

        const response = await api.delete(`/products/${id}`);

        return response.data;
    },

    uploadPhoto: async (id, file) => {

        const formData = new FormData();

        formData.append('photo', file);

        const response = await api.post(
            `/products/${id}/photo`,
            formData
        );

        return response.data;
    },

};

export default productService;
