import api from '../api/axios';

const productTypeService = {

    getAll: async () => {
        const response = await api.get('/product-types');
        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(`/product-types/${id}`);
        return response.data;
    },

    create: async (data) => {
        const response = await api.post('/product-types', data);
        return response.data;
    },

    update: async (id, data) => {
        const response = await api.put(`/product-types/${id}`, data);
        return response.data;
    },

    remove: async (id) => {
        const response = await api.delete(`/product-types/${id}`);
        return response.data;
    },

};

export default productTypeService;