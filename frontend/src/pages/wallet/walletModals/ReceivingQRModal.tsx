import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { QRCodeSVG } from 'qrcode.react';
import api from '@/lib/api';
import type { WalletReceivingQrResponse } from '@/types/AccountTypes';

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_DECODE_DIMENSION = 1800;

type ReceivingQRModalProps = {
    accountName: string;
    receivingQr: string | null;
    onSaved: (receivingQr: string | null) => void;
};

const getErrorMessage = (cause: unknown) =>
    cause instanceof Error ? cause.message : 'Unable to update the QR code.';

const ReceivingQRModal = ({ accountName, receivingQr, onSaved }: ReceivingQRModalProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [qrText, setQrText] = useState(receivingQr ?? '');
    const [hasLocalChange, setHasLocalChange] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!hasLocalChange) setQrText(receivingQr ?? '');
    }, [receivingQr, hasLocalChange]);

    const saveQr = async (value: string | null) => {
        const { data } = await api.patch<WalletReceivingQrResponse>('/api/wallets/receiving-qr', {
            accountName,
            receivingQr: value,
        });
        setQrText(data.receiving_qr ?? '');
        setHasLocalChange(true);
        onSaved(data.receiving_qr);
    };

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

            await saveQr(decodedCode.data);
        } catch (cause) {
            setError(getErrorMessage(cause));
            console.error('Unable to save receiving QR code:', cause);
        } finally {
            if (imageUrl) URL.revokeObjectURL(imageUrl);
            setLoading(false);
        }
    };

    const clearQr = async () => {
        setError('');
        setLoading(true);

        try {
            await saveQr(null);
        } catch (cause) {
            setError(getErrorMessage(cause));
            console.error('Unable to clear receiving QR code:', cause);
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="w-full rounded-t-2xl bg-white px-4 py-5 text-left text-dark dark:bg-dark dark:text-white lg:rounded-2xl">
            <h2 className="text-lg font-semibold">Receiving QR Code</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{accountName}</p>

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
                    <div className="flex justify-center rounded-lg  p-4">
                        <QRCodeSVG fgColor="#ffffff" bgColor="transparent" value={qrText} size={220} title={`${accountName} receiving QR code`} />
                    </div>
                </div>
            )}
            {!qrText && (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                    No receiving QR code is saved for this account.
                </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    className="rounded-xl bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {loading ? 'Processing QR code...' : 'Upload QR code image'}
                </button>
                {qrText && (
                    <button
                        type="button"
                        onClick={() => void clearQr()}
                        disabled={loading}
                        className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/30"
                    >
                        Clear QR code
                    </button>
                )}
            </div>
        </section>
    );
};

export default ReceivingQRModal;
