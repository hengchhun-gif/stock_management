import {
    LayoutDashboard,
    FolderTree,
    Package,
    Warehouse,
    ShoppingCart,
    ChartColumn,
    Users,
    Settings,
    Store,
    ClipboardList,
} from 'lucide-react';

export const getNavigation = (role) => {

    if (role === 'client') {
        return [
            { name: 'Store', path: '/', icon: Store },
            {
                name: 'Product Catalog',
                path: '/catalog',
                icon: Store,
            },
        ];
    }

    const base = role === 'admin'
        ? '/admin'
        : '/manager';

    return [
        {
            name: 'Dashboard',
            path: base,
            icon: LayoutDashboard,
        },
        {
            name: 'Categories',
            path: `${base}/categories`,
            icon: FolderTree,
            permission: 'manage_categories',
        },
        {
            name: 'Products',
            path: `${base}/products`,
            icon: Package,
        },
        {
            name: 'Inventory',
            path: `${base}/inventory`,
            icon: Warehouse,
            permission: 'manage_stock',
        },
        {
            name: 'Orders',
            path: '/admin/orders',
            icon: ClipboardList,
            adminOnly: true,
        },
        {
            name: 'Sales',
            path: `${base}/sales`,
            icon: ShoppingCart,
            permission: 'create_sales',
        },
        {
            name: 'Reports',
            path: `${base}/reports`,
            icon: ChartColumn,
            any: ['create_sales', 'manage_stock'],
        },
        {
            name: 'Users',
            path: `${base}/users`,
            icon: Users,
            adminOnly: true,
        },
        {
            name: 'Settings',
            path: `${base}/settings`,
            icon: Settings,
            adminOnly: true,
        },
    ];
};
