import { lazy, Suspense } from 'react';
import Loading from './components/common/Loading';
import Products from './pages/shared/Products';
import {
    Routes,
    Route,
    Navigate,
} from 'react-router-dom';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/shared/Profile';

import ProtectedRoute from './routes/ProtectedRoute';
import PermissionRoute from './routes/PermissionRoute';

import DashboardLayout from './layouts/DashboardLayout';

import ManagerDashboard from './pages/manager/Dashboard';
import Catalog from './pages/client/Catalog';

import { useAuth } from './hooks/useAuth';
import { getRoleRedirect } from './utils/roleRedirect';

import Categories from './pages/shared/Categories';
import ProductTypes from './pages/shared/ProductTypes';

import Inventory from './pages/shared/Inventory'
import Sales from './pages/shared/Sales'
import Orders from './pages/admin/Orders'
import Users from './pages/admin/Users'
import Settings from './pages/admin/Settings'

const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const Reports = lazy(() => import('./pages/shared/Reports'));

// Default redirection

function HomeRedirect() {

    const { user } = useAuth();

    if (!user || user.role === 'client') {
        return <Catalog storefront />
    }

    return (
        <Navigate
            to={getRoleRedirect(user.role)}
            replace
        />
    );
}


// Application routes

export default function App() {

    return (
    <Suspense fallback={<Loading />}>
        <Routes>
            <Route path="/register" element={<Register />} />

            <Route
                path="/"
                element={<HomeRedirect />}
            />

            <Route
                path="/login"
                element={<Login />}
            />


            <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                    <Route path="/profile" element={<Profile />} />
                </Route>
            </Route>

            {/* ADMIN ROUTES */}

            <Route
                element={
                    <ProtectedRoute roles={['admin']} />
                }
            >

                <Route
                    path="/admin"
                    element={<DashboardLayout />}
                >

                    <Route
                        index
                        element={<AdminDashboard />}
                    />

                    <Route
                        path="categories"
                        element={<Categories />}
                    />

                    <Route
                        path="categories/:categoryId/types"
                        element={<ProductTypes />}
                    />

                    <Route
                        path="products"
                        element={<Products />}
                    />

                    <Route
                        path="inventory"
                        element={<Inventory />}
                    />

                    <Route path="orders" element={<Orders />} />
                    <Route
                        path="sales"
                        element={<Sales />}
                    />

                    <Route
                        path="reports"
                        element={<Reports />}
                    />

                    <Route
                        path="users"
                        element={<Users />}
                    />

                    <Route
                        path="settings"
                        element={<Settings />}
                    />

                </Route>

            </Route>


            {/* DESK MANAGER ROUTES */}

            <Route
                element={
                    <ProtectedRoute
                        roles={['desk_manager']}
                    />
                }
            >

                <Route
                    path="/manager"
                    element={<DashboardLayout />}
                >

                    <Route
                        index
                        element={<ManagerDashboard />}
                    />

                    <Route
                        path="products"
                        element={<Products />}
                    />

                    <Route
                        element={
                            <PermissionRoute
                                permissions={['manage_categories']}
                            />
                        }
                    >

                        <Route
                            path="categories"
                            element={<Categories />}
                        />

                        <Route
                            path="categories/:categoryId/types"
                            element={<ProductTypes />}
                        />

                    </Route>

                    <Route
                        element={
                            <PermissionRoute
                                permissions={['manage_stock']}
                            />
                        }
                    >

                        <Route
                            path="inventory"
                            element={<Inventory />}
                        />

                    </Route>

                    <Route
                        element={
                            <PermissionRoute
                                permissions={['create_sales']}
                            />
                        }
                    >

                        <Route
                            path="sales"
                            element={<Sales />}
                        />

                    </Route>

                    <Route element={<PermissionRoute any permissions={['create_sales','manage_stock']} />}>
                        <Route
                            path="reports"
                            element={<Reports />}
                        />

                    </Route>

                </Route>



            </Route>

            {/* CLIENT ROUTES */}

            <Route
                element={
                    <ProtectedRoute roles={['client']} />
                }
            >

                <Route element={<DashboardLayout />}>

                    <Route
                        path="/catalog"
                        element={<Catalog />}
                    />

                </Route>

            </Route>


            {/* UNKNOWN ROUTES */}

            <Route
                path="*"
                element={<HomeRedirect />}
            />

        </Routes>
    </Suspense>
    );
}
