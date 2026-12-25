export const getRoleRedirect = (role) => {

    switch (role) {

        case 'admin':
            return '/admin';

        case 'desk_manager':
            return '/manager';

        case 'client':
            return '/catalog';

        default:
            return '/login';

    }

};