export const formatCurrency = (value) => {

    if (value === null || value === undefined) {
        return '—';
    }

    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(Number(value));

};

export const formatNumber = (value) => {

    if (value === null || value === undefined) {
        return '—';
    }

    return new Intl.NumberFormat('en-US')
        .format(Number(value));

};

export const formatDate = (value) => {

    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Phnom_Penh',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    }).format(date);

};