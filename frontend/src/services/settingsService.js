import api from '../api/axios'

export default {
    get: async () => (await api.get('/settings')).data,
    saveStore: async data => {
        data.set('_method', 'PUT')
        return (await api.post('/settings', data)).data
    },
    update: async data => (await api.put('/settings',data)).data,
}
