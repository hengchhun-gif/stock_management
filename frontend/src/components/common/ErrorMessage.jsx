import {
    AlertCircle,
    RefreshCw,
} from 'lucide-react';

export default function ErrorMessage({
    message,
    onRetry,
}) {
    return (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-6">

            <div className="flex items-center gap-3 text-red-600">

                <AlertCircle size={24} />

                <p className="font-medium">
                    {message}
                </p>

            </div>

            {onRetry && (
                <button
                    onClick={onRetry}
                    className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg mt-4"
                >
                    <RefreshCw size={16} />
                    Try Again
                </button>
            )}

        </div>
    );
}