import { useState } from 'react';
import { X, LoaderCircle } from 'lucide-react';

import productTypeService from '../../services/productTypeService';
import { getErrorMessage } from '../../utils/errorHandler';

export default function ProductTypeForm({
    categoryId,
    productType = null,
    onClose,
    onSuccess,
}) {

    const [name, setName] = useState(
        productType?.name ?? ''
    );

    const [description, setDescription] = useState(
        productType?.description ?? ''
    );

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const isEditing = Boolean(productType);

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

                await productTypeService.update(
                    productType.id,
                    data
                );

            } else {

                await productTypeService.create({
                    ...data,
                    category_id: Number(categoryId),
                });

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
                aria-labelledby="type-form-title"
                className="bg-white w-full max-w-md rounded-xl p-6 shadow-xl max-h-[90vh] overflow-y-auto"
            >

                <div className="flex items-center justify-between mb-6">

                    <h2
                        id="type-form-title"
                        className="text-xl font-bold"
                    >
                        {isEditing
                            ? 'Edit Product Type'
                            : 'Add Product Type'}
                    </h2>

                    <button
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Close form"
                    >
                        <X size={24} />
                    </button>

                </div>

                {error && (
                    <div
                        role="alert"
                        className="bg-red-50 text-red-600 p-3 rounded-lg mb-4"
                    >
                        {error}
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >

                    <div>

                        <label
                            htmlFor="type-name"
                            className="block text-sm font-medium mb-2"
                        >
                            Product Type Name *
                        </label>

                        <input
                            id="type-name"
                            type="text"
                            value={name}
                            onChange={(e) =>
                                setName(e.target.value)
                            }
                            placeholder="e.g. Folding Cage"
                            required
                            maxLength={255}
                            disabled={loading}
                            className="w-full border border-slate-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
                        />

                    </div>

                    <div>

                        <label
                            htmlFor="type-description"
                            className="block text-sm font-medium mb-2"
                        >
                            Description
                        </label>

                        <textarea
                            id="type-description"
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

                    <div className="flex justify-end gap-3">

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="border border-slate-300 px-4 py-2 rounded-lg"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-50"
                        >

                            {loading && (
                                <LoaderCircle
                                    size={18}
                                    className="animate-spin"
                                />
                            )}

                            {loading ? 'Saving...' : 'Save Type'}

                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}