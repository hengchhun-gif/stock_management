import {
    useState,
    useEffect,
} from 'react';

import {
    useParams,
    Link,
} from 'react-router-dom';

import {
    Plus,
    Folder,
    Pencil,
    Trash2,
    Search,
    ArrowLeft,
    RefreshCw,
    ArrowRight,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';

import categoryService from '../../services/categoryService';
import productTypeService from '../../services/productTypeService';

import { getErrorMessage } from '../../utils/errorHandler';

import Loading from '../../components/common/Loading';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';

import ProductTypeForm from '../../components/productTypes/ProductTypeForm';

export default function ProductTypes() {

    const { categoryId } = useParams();

    return <CategoryTypes key={categoryId} categoryId={categoryId} />;
}

function CategoryTypes({ categoryId }) {
    const { user, hasPermission } = useAuth();

    const canManage = hasPermission('manage_categories');

    const base = user.role === 'admin'
        ? '/admin'
        : '/manager';

    const [category, setCategory] = useState(null);
    const [types, setTypes] = useState([]);
    const [search, setSearch] = useState('');

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [success, setSuccess] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [selectedType, setSelectedType] = useState(null);
    const [deletingId, setDeletingId] = useState(null);


    // Load category and product types

    const [revision, setRevision] = useState(0);

    const fetchTypes = () => {
        setLoading(true);
        setError('');
        setRevision(value => value + 1);
    };

    useEffect(() => {
        let current = true;

        async function load() {
            try {
                const response = await categoryService.getTypes(categoryId);
                if (!current) return;

                if (String(response?.category?.id) !== categoryId || !Array.isArray(response.types)) {
                    setError('The server returned unexpected product type data.');
                    return;
                }

                setCategory(response.category);
                setTypes(response.types);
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
    }, [categoryId, revision]);

    // Add type

    const handleAdd = () => {

        setSelectedType(null);
        setSuccess('');
        setActionError('');
        setShowForm(true);

    };


    // Edit type

    const handleEdit = (type) => {

        setSelectedType(type);
        setSuccess('');
        setActionError('');
        setShowForm(true);

    };


    // Save success

    const handleSuccess = () => {

        setShowForm(false);

        setSuccess(
            selectedType
                ? 'Product type updated successfully.'
                : 'Product type created successfully.'
        );

        setSelectedType(null);

        fetchTypes();

    };


    // Delete type

    const handleDelete = async (type) => {

        if (deletingId !== null) return;

        const confirmed = window.confirm(
            `Delete "${type.name}"?`
        );

        if (!confirmed) return;

        setDeletingId(type.id);
        setActionError('');
        setSuccess('');

        try {

            await productTypeService.remove(type.id);

            setSuccess('Product type deleted successfully.');

            fetchTypes();

        } catch (error) {

            setActionError(getErrorMessage(error));

        } finally {

            setDeletingId(null);

        }
    };


    // Search product types

    const filteredTypes = types.filter((type) => {

        const keyword = search.trim().toLowerCase();

        return (
            type.name.toLowerCase().includes(keyword)
            ||
            (type.description ?? '')
                .toLowerCase()
                .includes(keyword)
        );

    });


    if (loading) {
        return <Loading message="Loading product types..." />;
    }

    if (error) {
        return (
            <ErrorMessage
                message={error}
                onRetry={fetchTypes}
            />
        );
    }


    return (
        <div className="space-y-6">

            {/* Back button */}

            <Link
                to={`${base}/categories`}
                className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
            >
                <ArrowLeft size={18} />
                Back to Categories
            </Link>


            {/* Heading */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-bold text-slate-900">
                        {category?.name}
                    </h1>

                    <p className="text-slate-500 mt-1">
                        Category #{category.id} ? {types.length} product types
                    </p>

                </div>

                {canManage && (

                    <button
                        onClick={handleAdd}
                        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-3 rounded-lg"
                    >
                        <Plus size={20} />
                        Add Type
                    </button>

                )}

            </div>


            {/* Success and error messages */}

            {success && (

                <div
                    role="status"
                    className="bg-green-50 text-green-700 border border-green-200 p-4 rounded-lg"
                >
                    {success}
                </div>

            )}

            {actionError && (
                <ErrorMessage message={actionError} />
            )}


            {/* Search */}

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3">

                <div className="relative flex-1 min-w-200px">

                    <Search
                        size={20}
                        className="absolute left-3 top-3 text-slate-400"
                    />

                    <input
                        type="search"
                        aria-label="Search product types"
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                        placeholder="Search product types..."
                        className="w-full border border-slate-300 rounded-lg py-3 pl-10 pr-4"
                    />

                </div>

                <button
                    onClick={fetchTypes}
                    className="flex items-center gap-2 border border-slate-300 rounded-lg px-4 py-2"
                >
                    <RefreshCw size={18} />
                    Refresh
                </button>

            </div>


            {/* Product type cards */}

            {filteredTypes.length === 0 ? (

                <div className="bg-white rounded-xl border border-slate-200">

                    <EmptyState
                        message={search.trim()
                            ? 'No product types match your search.'
                            : `No product types have been added to ${category.name} (category #${category.id}).`}
                    />

                </div>

            ) : (

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

                    {filteredTypes.map((type) => (

                        <div
                            key={type.id}
                            className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition"
                        >

                            <div className="w-14 h-14 bg-yellow-50 text-yellow-600 rounded-xl flex items-center justify-center mb-4">

                                <Folder size={30} />

                            </div>

                            <h2 className="text-lg font-bold">
                                {type.name}
                            </h2>

                            <p className="text-sm text-slate-500 mt-2 min-h-10">
                                {type.description || 'No description'}
                            </p>

                            <div className="border-t border-slate-100 mt-4 pt-4 flex flex-wrap items-center justify-between gap-3">

                                <Link
                                    to={`${base}/products?category_id=${categoryId}&type_id=${type.id}`}
                                    className="flex items-center gap-1 text-blue-600 text-sm font-medium"
                                >
                                    View Products
                                    <ArrowRight size={16} />
                                </Link>

                                {canManage && (

                                    <div className="flex gap-2">

                                        <button
                                            onClick={() => handleEdit(type)}
                                            aria-label={`Edit ${type.name}`}
                                            className="bg-blue-50 text-blue-600 p-2 rounded-lg"
                                        >
                                            <Pencil size={18} />
                                        </button>

                                        <button
                                            onClick={() => handleDelete(type)}
                                            disabled={deletingId !== null}
                                            aria-label={`Delete ${type.name}`}
                                            className="bg-red-50 text-red-600 p-2 rounded-lg disabled:opacity-50"
                                        >
                                            <Trash2 size={18} />
                                        </button>

                                    </div>

                                )}

                            </div>

                        </div>

                    ))}

                </div>

            )}


            {/* Add and edit form */}

            {showForm && canManage && (

                <ProductTypeForm
                    categoryId={categoryId}
                    productType={selectedType}
                    onClose={() => setShowForm(false)}
                    onSuccess={handleSuccess}
                />

            )}

        </div>
    );
}