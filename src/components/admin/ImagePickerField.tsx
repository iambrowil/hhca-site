import { Image as ImageIcon, Loader2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { useCms } from '../../context/CmsContext';
import { BUNDLED_CAMPUS_IMAGES } from '../../data/defaultContent';
import { auth } from '../../firebase';
import { uploadImageFile, withBase } from '../../utils/media';
import { ResilientImage } from '../ResilientImage';

interface ImagePickerFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  helperText?: string;
}

export function ImagePickerField({
  label,
  value,
  onChange,
  helperText,
}: ImagePickerFieldProps) {
  const { siteConfig } = useCms();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const hasCloudinary = Boolean(
    siteConfig.cloudinaryCloudName?.trim() && siteConfig.cloudinaryUploadPreset?.trim()
  );

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Sign in required to upload images.');
      const url = await uploadImageFile(file, {
        idToken: token,
        cloudinaryCloudName: siteConfig.cloudinaryCloudName,
        cloudinaryUploadPreset: siteConfig.cloudinaryUploadPreset,
      });
      onChange(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300">
        {label}
      </label>
      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="w-28 h-20 border border-[#e9e0dd] dark:border-neutral-700 bg-[#f6f0ed] dark:bg-neutral-800 shrink-0 overflow-hidden">
          <ResilientImage src={value} alt={label} fallbackLabel="No image" />
        </div>

        <div className="flex-1 w-full space-y-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/assets/... or https://..."
            className="w-full px-3 py-2 text-xs font-mono border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[#201d1e] dark:text-neutral-100"
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/webp,image/jpeg,image/png"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploading ? 'Optimizing...' : 'Upload Photo'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLibrary((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-[#201d1e] dark:text-neutral-100 hover:border-[#880a27] cursor-pointer whitespace-nowrap"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{showLibrary ? 'Hide Campus Library' : 'Choose Campus Photo'}</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="px-2.5 py-1.5 text-xs text-[#6f6869] dark:text-neutral-400 hover:text-[#880a27] dark:hover:text-rose-400 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <p className="text-[11px] text-[#6f6869] dark:text-neutral-400">
            {helperText
              ? helperText
              : hasCloudinary
                ? 'Uploads optimize to WebP via Cloudinary and work on GitHub Pages.'
                : 'Pick from Campus Library, paste an HTTPS image URL, or configure Cloudinary in Site Identity for GitHub Pages uploads.'}
          </p>

          {uploadError && (
            <p className="text-xs font-medium text-[#880a27] dark:text-rose-400" role="alert">
              {uploadError}
            </p>
          )}
        </div>
      </div>

      {showLibrary && (
        <div className="p-3 border border-[#e9e0dd] dark:border-neutral-700 bg-[#f6f0ed] dark:bg-neutral-800/70 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {BUNDLED_CAMPUS_IMAGES.map((img) => (
            <button
              key={img.url}
              type="button"
              onClick={() => {
                onChange(img.url);
                setShowLibrary(false);
              }}
              className={`text-left border p-1.5 bg-white dark:bg-neutral-900 hover:border-[#880a27] cursor-pointer ${
                value === img.url
                  ? 'border-[#880a27] ring-1 ring-[#880a27]'
                  : 'border-[#e9e0dd] dark:border-neutral-700'
              }`}
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#f6f0ed] dark:bg-neutral-800">
                <img
                  src={withBase(img.url)}
                  alt={img.label}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="mt-1 block text-[11px] font-medium text-[#201d1e] dark:text-neutral-200 truncate">
                {img.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
