import { LoaderCircle } from 'lucide-react';

export default function Loading({
    message = 'Loading data...',
}) {
    return (
        <div className="flex flex-col items-center justify-center min-h-64 gap-4">

            <LoaderCircle
                size={40}
                className="animate-spin text-blue-600"
            />

            <p className="text-slate-500">
                {message}
            </p>

        </div>
    );
}