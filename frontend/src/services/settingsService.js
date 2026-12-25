import api from '../api/axios'

export default {
    get: async () => (await api.get('/settings')).data,
    update: async data => (await api.put('/settings',data)).data,
}
