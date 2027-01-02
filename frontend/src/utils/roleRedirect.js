export const getRoleRedirect = (role, product) => {

    switch (role) {

        case 'admin':
            return '/admin';

        case 'desk_manager':
            return '/manager';

        case 'client':
            return /^[1-9]\d*$/.test(product) ? '/?product_id=' + product : '/';

        default:
            return '/login';

    }

};
