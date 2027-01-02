import api from '../api/axios'

export default {
    create: async data => (await api.post('/orders', data)).data,
    list: async params => (await api.get('/orders', { params })).data,
    review: async (id, status) => (await api.patch('/orders/' + id, { status })).data,
}
