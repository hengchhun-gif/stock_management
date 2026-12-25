import {
    useState,
    useEffect,
} from 'react';

import {
    Plus,
    Search,
    Pencil,
    Trash2,
    Folder,
    RefreshCw,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';

import categoryService from '../../services/categoryService';

import { getErrorMessage } from '../../utils/errorHandler';

import Loading from '../../components/common/Loading';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';

import CategoryForm from '../../components/categories/CategoryForm';

import { Link } from 'react-router-dom';


export default function Categories() {

    const { user, hasPermission } = useAuth();

    const base = user?.role === 'admin' ? '/admin' : '/manager';

    const canManage = hasPermission('manage_categories');

    const [categories, setCategories] = useState([]);

    const [search, setSearch] = useState('');

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');

    const [actionError, setActionError] = useState('');

    const [success, setSuccess] = useState('');

    const [showForm, setShowForm] = useState(false);

    const [selectedCategory, setSelectedCategory] =
        useState(null);

    const [deletingId, setDeletingId] = useState(null);


    // Get categories from Laravel

    const [revision, setRevision] = useState(0);

    const fetchCategories = () => {
        setLoading(true);
        setError('');
        setRevision(value => value + 1);
    };

    useEffect(() => {
        let current = true;

        async function load() {
            try {
                const response = await categoryService.getAll();
                if (!current) return;

                setCategories(response.data ?? response);
            } catch (error) {
                if (current) setError(getErrorMessage(error));
            } finally {
                if (current) setLoading(false);
            }
        }

        load();
        return () => {
            current = false;
        };
    }, [revision]);

    // Open add form

    const handleAdd = () => {

        setSelectedCategory(null);
        setActionError('');
        setSuccess('');
        setShowForm(true);

    };


    // Open edit form

    const handleEdit = (category) => {

        setSelectedCategory(category);
        setActionError('');
        setSuccess('');
        setShowForm(true);

    };


    // After saving category

    const handleSuccess = () => {

        setShowForm(false);

        setSuccess(
            selectedCategory
                ? 'Category updated successfully.'
                : 'Category created successfully.'
        );

        setSelectedCategory(null);

        fetchCategories();

    };


    // Delete category

    const handleDelete = async (category) => {

        if (deletingId !== null) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete "${category.name}"?`
        );

        if (!confirmed) return;

        setDeletingId(category.id);
        setActionError('');
        setSuccess('');

        try {

            await categoryService.remove(category.id);

            setSuccess('Category deleted successfully.');

            fetchCategories();

        } catch (error) {

            setActionError(getErrorMessage(error));

        } finally {

            setDeletingId(null);

        }

    };


    // Search categories

    const filteredCategories = categories.filter(
        (category) => {

            const keyword = search.trim().toLowerCase();

            return (
                category.name.toLowerCase().includes(keyword)
                ||
                (category.description ?? '')
                    .toLowerCase()
                    .includes(keyword)
            );

        }
    );


    return (
        <div className="space-y-6">

            {/* Page heading */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-bold text-slate-900">
                        Categories
                    </h1>

                    <p className="text-slate-500 mt-1">
                        Manage product categories
                    </p>

                </div>

                {canManage && (

                    <button
                        onClick={handleAdd}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg"
                    >
                        <Plus size={20} />
                        Add Category
                    </button>

                )}

            </div>


            {/* Success message */}

            {success && (

                <div role="status" className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4">
                    {success}
                </div>

            )}


            {/* Action error */}

            {actionError && (

                <ErrorMessage message={actionError} />

            )}


            {/* Search and refresh */}

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3">

                <div className="relative flex-1 min-w-200px">

                    <Search
                        size={20}
                        className="absolute left-3 top-3 text-slate-400"
                    />

                    <input
                        type="search"
                        aria-label="Search categories"
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                        placeholder="Search categories..."
                        className="w-full border border-slate-300 rounded-lg py-3 pl-10 pr-4 outline-none focus:ring-2 focus:ring-blue-500"
                    />

                </div>

                <button
                    onClick={fetchCategories}
                    disabled={loading}
                    className="flex items-center gap-2 border border-slate-300 px-4 py-2 rounded-lg hover:bg-slate-50"
                >

                    <RefreshCw
                        size={18}
                        className={loading ? 'animate-spin' : ''}
                    />

                    Refresh

                </button>

            </div>


            {/* Category table */}

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">

                <div className="p-5 border-b border-slate-200">

                    <h2 className="font-semibold">
                        All Categories ({filteredCategories.length})
                    </h2>

                </div>

                {loading ? (

                    <Loading message="Loading categories..." />

                ) : error ? (

                    <div className="p-5">

                        <ErrorMessage
                            message={error}
                            onRetry={fetchCategories}
                        />

                    </div>

                ) : filteredCategories.length === 0 ? (

                    <EmptyState message="No categories found." />

                ) : (

                    <div className="overflow-x-auto">

                        <table className="w-full text-sm">

                            <thead className="bg-slate-50 text-slate-600">

                                <tr>

                                    <th className="p-4 text-left">
                                        ID
                                    </th>

                                    <th className="p-4 text-left">
                                        Category Name
                                    </th>

                                    <th className="p-4 text-left">
                                        Description
                                    </th>

                                    {canManage && (

                                        <th className="p-4 text-right">
                                            Actions
                                        </th>

                                    )}

                                </tr>

                            </thead>

                            <tbody>

                                {filteredCategories.map((category) => (

                                    <tr
                                        key={category.id}
                                        className="border-b border-slate-100 hover:bg-slate-50"
                                    >

                                        <td className="p-4 text-slate-500">
                                            {category.id}
                                        </td>

                                        <td className="p-4">

                                            <Link
                                                to={`${base}/categories/${category.id}/types`}
                                                className="flex items-center gap-3 font-semibold text-blue-600 hover:underline"
                                            >
                                                <span className="rounded-lg bg-yellow-50 p-2.5 text-yellow-600">
                                                    <Folder size={22} />
                                                </span>
                                                {category.name}
                                            </Link>

                                        </td>

                                        <td className="p-4 text-slate-500">
                                            {category.description || '—'}
                                        </td>

                                        {canManage && (

                                            <td className="p-4">

                                                <div className="flex justify-end gap-2">

                                                    <button
                                                        onClick={() =>
                                                            handleEdit(category)
                                                        }
                                                        title="Edit category"
                                                        aria-label={`Edit ${category.name}`}
                                                        className="bg-blue-50 text-blue-600 p-2 rounded-lg hover:bg-blue-100"
                                                    >
                                                        <Pencil size={18} />
                                                    </button>

                                                    <button
                                                        onClick={() =>
                                                            handleDelete(category)
                                                        }
                                                        disabled={deletingId !== null}
                                                        title="Delete category"
                                                        aria-label={`Delete ${category.name}`}
                                                        className="bg-red-50 text-red-600 p-2 rounded-lg hover:bg-red-100 disabled:opacity-50"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>

                                                </div>

                                            </td>

                                        )}

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>


            {/* Add and edit modal */}

            {showForm && canManage && (

                <CategoryForm
                    category={selectedCategory}
                    onClose={() => setShowForm(false)}
                    onSuccess={handleSuccess}
                />

            )}

        </div>
    );
}