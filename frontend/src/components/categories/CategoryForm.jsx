import { useState } from 'react';
import { X, LoaderCircle } from 'lucide-react';

import categoryService from '../../services/categoryService';

import { getErrorMessage } from '../../utils/errorHandler';

export default function CategoryForm({
    category = null,
    onClose,
    onSuccess,
}) {

    const [name, setName] = useState(
        category?.name ?? ''
    );

    const [description, setDescription] = useState(
        category?.description ?? ''
    );

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState('');

    const isEditing = Boolean(category);


    const handleSubmit = async (event) => {

        event.preventDefault();

        if (loading) return;

        setLoading(true);
        setError('');

        try {

            const data = {
                name: name.trim(),
                description: description.trim() || null,
            };

            if (isEditing) {

                await categoryService.update(
                    category.id,
                    data
                );

            } else {

                await categoryService.create(data);

            }

            onSuccess();

        } catch (error) {

            setError(getErrorMessage(error));

        } finally {

            setLoading(false);

        }
    };


    return (
        <div className="fixed inset-0 z-60 bg-black/50 flex items-center justify-center p-4">

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="category-form-title"
                className="bg-white w-full max-w-md rounded-xl shadow-xl p-6 max-h-[90vh] overflow-y-auto"
            >

                {/* Heading */}

                <div className="flex items-center justify-between mb-6">

                    <h2
                        id="category-form-title"
                        className="text-xl font-bold"
                    >
                        {isEditing
                            ? 'Edit Category'
                            : 'Add Category'}
                    </h2>

                    <button
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Close"
                        className="text-slate-500"
                    >
                        <X size={24} />
                    </button>

                </div>


                {/* Error message */}

                {error && (

                    <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">
                        {error}
                    </div>

                )}


                {/* Form */}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >

                    <div>

                        <label
                            htmlFor="category-name"
                            className="block text-sm font-medium mb-2"
                        >
                            Category Name *
                        </label>

                        <input
                            id="category-name"
                            type="text"
                            value={name}
                            onChange={(e) =>
                                setName(e.target.value)
                            }
                            placeholder="e.g. Dog Cage"
                            required
                            maxLength={255}
                            disabled={loading}
                            className="w-full border border-slate-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
                        />

                    </div>


                    <div>

                        <label
                            htmlFor="category-description"
                            className="block text-sm font-medium mb-2"
                        >
                            Description
                        </label>

                        <textarea
                            id="category-description"
                            value={description}
                            onChange={(e) =>
                                setDescription(e.target.value)
                            }
                            placeholder="Enter description..."
                            rows={4}
                            disabled={loading}
                            className="w-full border border-slate-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
                        />

                    </div>


                    {/* Buttons */}

                    <div className="flex justify-end gap-3">

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="border border-slate-300 px-4 py-2.5 rounded-lg"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg disabled:opacity-50"
                        >

                            {loading && (
                                <LoaderCircle
                                    size={18}
                                    className="animate-spin"
                                />
                            )}

                            {loading
                                ? 'Saving...'
                                : 'Save Category'}

                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}