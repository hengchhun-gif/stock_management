import api from '../api/axios';

const reportService = {

    getSalesReport: async (params = {}) => {

        const response = await api.get(
            '/reports/sales',
            { params }
        );

        return response.data;

    },

    getInventoryReport: async (params = {}) => {

        const response = await api.get(
            '/reports/inventory',
            { params }
        );

        return response.data;

    },

    getTopProducts: async (params = {}) => {

        const response = await api.get(
            '/reports/top-products',
            { params }
        );

        return response.data;

    },

};

export default reportService;