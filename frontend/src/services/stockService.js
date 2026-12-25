import api from '../api/axios';

const stockService = {

    stockIn: async (data) => {
        const response = await api.post('/stock/in', data);
        return response.data;
    },

    stockOut: async (data) => {
        const response = await api.post('/stock/out', data);
        return response.data;
    },

    getTransactions: async (params = {}) => {

        const response = await api.get(
            '/stock/transactions',
            { params }
        );

        return response.data;
    },

    getTransaction: async (id) => {

        const response = await api.get(
            `/stock/transactions/${id}`
        );

        return response.data;
    },

    getProductHistory: async (id, params = {}) => {

        const response = await api.get(
            `/products/${id}/stock-history`,
            { params }
        );

        return response.data;
    },

    getLowStock: async (params = {}) => {

        const response = await api.get(
            '/stock/low-stock',
            { params }
        );

        return response.data;
    },

};

export default stockService;