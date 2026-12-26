import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { QRCodeSVG } from 'qrcode.react';

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_DECODE_DIMENSION = 1800;
const STORAGE_KEY_PREFIX = 'receivingQrText';

type ReceivingQRModalProps = {
    accountKey: string;
};

const getStorageKey = (accountKey: string) => `${STORAGE_KEY_PREFIX}:${encodeURIComponent(accountKey)}`;

const getErrorMessage = (cause: unknown) =>
    cause instanceof Error ? cause.message : 'Unable to read or save the QR code.';

const ReceivingQRModal = ({ accountKey }: ReceivingQRModalProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [qrText, setQrText] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const storageKey = getStorageKey(accountKey);

    useEffect(() => {
        try {
            setQrText(window.localStorage.getItem(storageKey) ?? '');
            setError('');
        } catch (cause) {
            setError(getErrorMessage(cause));
        }
    }, [storageKey]);

    const handleFile = async (file: File) => {
        setError('');

        if (!file.type.startsWith('image/')) {
            setError('Choose an image file containing a QR code.');
            return;
        }

        if (file.size > MAX_IMAGE_SIZE_BYTES) {
            setError('The image must be 10 MB or smaller.');
            return;
        }

        setLoading(true);
        let imageUrl: string | null = null;

        try {
            imageUrl = URL.createObjectURL(file);
            const image = new Image();
            image.src = imageUrl;
            await image.decode();

            const scale = Math.min(1, MAX_DECODE_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

            const context = canvas.getContext('2d', { willReadFrequently: true });
            if (!context) {
                throw new Error('Unable to process this image in your browser.');
            }

            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            const decodedCode = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'attemptBoth',
            });

            if (!decodedCode?.data) {
                throw new Error('No readable QR code was found in the selected image.');
            }

            window.localStorage.setItem(storageKey, decodedCode.data);
            setQrText(decodedCode.data);
        } catch (cause) {
            setError(getErrorMessage(cause));
        } finally {
            if (imageUrl) URL.revokeObjectURL(imageUrl);
            setLoading(false);
        }
    };

    const walletName = window.location.pathname.split("/").filter(Boolean).pop();

    return (
        <section className="w-full rounded-t-2xl bg-white px-4 py-5 text-left text-dark dark:bg-dark dark:text-white lg:rounded-2xl">
            <h2 className="text-lg font-semibold">Receiving QR Code</h2>

            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                aria-label="Choose a QR code image"
                className="sr-only"
                tabIndex={-1}
                onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = '';
                    if (file) void handleFile(file);
                }}
            />
            
            {error && (
                <p className="mt-3 text-sm text-red-600 dark:text-red-400" role="alert">
                    {error}
                </p>
            )}

            {qrText && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-light-dark dark:bg-medium-dark">
                    <div className="mt-3 flex justify-center rounded-lg p-2">
                        
                        <div className="rounded-2xl p-4">
                            <p className="text-lg font-bold text-center mb-2">{walletName}</p>
                            <QRCodeSVG fgColor="#ffffff" bgColor="transparent" value={qrText} size={220} title="Receiving QR code" />
                        </div>
                    </div>
                </div>
            )}

            <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                className="mt-4 rounded-xl bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {loading ? 'Reading QR code...' : 'Upload QR code image'}
            </button>
        </section>
    );
};

export default ReceivingQRModal;
