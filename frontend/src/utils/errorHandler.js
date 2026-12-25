export const getErrorMessage = (error) => {

    if (!error.response) {
        return 'Cannot connect to the server. Please try again.';
    }

    const status = error.response.status;

    const data = error.response.data;

    switch (status) {

        case 401:
            return 'Please log in again.';

        case 403:
            return 'You do not have permission.';

        case 404:
            return 'Requested data was not found.';

        case 409:
            return data?.message || 'Operation conflict.';

        case 422:
            return Object.values(data?.errors || {})
                .flat()
                .join(' ') || 'Invalid input.';

        case 429:
            return 'Too many requests. Please try again later.';

        case 500:
            return 'Server error. Please try again.';

        default:
            return data?.message || 'Something went wrong.';

    }

};