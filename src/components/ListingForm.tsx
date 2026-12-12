"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { formatINR } from "@/lib/listings";

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format"));
      img.onload = () => {
        const maxDim = 1000;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function checkImageLoadable(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(false), 6000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(true);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    img.src = url;
  });
}

export interface ListingFormValues {
  id?: string;
  title: string;
  description: string;
  listingType: "WHOLE_HOUSE" | "HOSTEL_BED";
  houseCategory: "ONE_BHK" | "TWO_BHK" | "STUDIO" | "SINGLE_ROOM" | "PG_HOSTEL";
  gender: "BOYS" | "GIRLS" | null;
  city: string;
  locality: string;
  monthlyRent: number;
  securityDeposit: number;
  maintenance: number;
  furnishing: "FURNISHED" | "SEMI_FURNISHED" | "UNFURNISHED";
  bedrooms: number;
  bathrooms: number;
  floorInfo: string;
  bedCount: number;
  photos: string[];
  status?: "AVAILABLE" | "RENTED" | "HIDDEN";
}

const DEFAULT_VALUES: ListingFormValues = {
  title: "",
  description: "",
  listingType: "WHOLE_HOUSE",
  houseCategory: "ONE_BHK",
  gender: null,
  city: "",
  locality: "",
  monthlyRent: 8000,
  securityDeposit: 16000,
  maintenance: 500,
  furnishing: "SEMI_FURNISHED",
  bedrooms: 1,
  bathrooms: 1,
  floorInfo: "",
  bedCount: 1,
  photos: [],
};

const CATEGORY_OPTIONS = [
  { label: "1 BHK", value: "ONE_BHK" },
  { label: "2 BHK", value: "TWO_BHK" },
  { label: "Studio", value: "STUDIO" },
  { label: "Single room", value: "SINGLE_ROOM" },
  { label: "Hostel / PG", value: "PG_HOSTEL" },
] as const;

export function ListingForm({
  mode,
  initialValues,
}: {
  mode: "create" | "edit";
  initialValues?: Partial<ListingFormValues>;
}) {
  const router = useRouter();
  const merged = { ...DEFAULT_VALUES, ...initialValues };

  const [title, setTitle] = useState(merged.title);
  const [description, setDescription] = useState(merged.description);
  const [listingType, setListingType] = useState<"WHOLE_HOUSE" | "HOSTEL_BED">(
    merged.listingType
  );
  const [houseCategory, setHouseCategory] = useState<
    ListingFormValues["houseCategory"]
  >(merged.houseCategory);
  const [gender, setGender] = useState<"BOYS" | "GIRLS" | null>(merged.gender);
  const [city, setCity] = useState(merged.city);
  const [locality, setLocality] = useState(merged.locality);
  const [monthlyRent, setMonthlyRent] = useState(String(merged.monthlyRent));
  const [securityDeposit, setSecurityDeposit] = useState(
    String(merged.securityDeposit)
  );
  const [maintenance, setMaintenance] = useState(String(merged.maintenance));
  const [furnishing, setFurnishing] = useState<ListingFormValues["furnishing"]>(
    merged.furnishing
  );
  const [bedrooms, setBedrooms] = useState(String(merged.bedrooms));
  const [bathrooms, setBathrooms] = useState(String(merged.bathrooms));
  const [floorInfo, setFloorInfo] = useState(merged.floorInfo);
  const [bedCount, setBedCount] = useState(String(Math.max(1, merged.bedCount)));
  const [photos, setPhotos] = useState<string[]>(merged.photos);
  const [photoInput, setPhotoInput] = useState("");
  const [photoHint, setPhotoHint] = useState("");
  const [checkingPhoto, setCheckingPhoto] = useState(false);
  const [status, setStatus] = useState<"AVAILABLE" | "RENTED" | "HIDDEN">(
    merged.status ?? "AVAILABLE"
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const numericRent = Number(monthlyRent) || 0;
  const numericDeposit = Number(securityDeposit) || 0;
  const numericMaintenance = Number(maintenance) || 0;
  const initialTotal = numericRent + numericDeposit + numericMaintenance;

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setPhotoHint("");
    setError("");
    const remainingSlots = 6 - photos.length;
    if (remainingSlots <= 0) {
      setPhotoHint("Maximum 6 photos allowed per listing.");
      return;
    }

    setCheckingPhoto(true);
    try {
      const selected = files.slice(0, remainingSlots);
      const compressed = await Promise.all(selected.map(compressImageFile));
      setPhotos((prev) => [...prev, ...compressed].slice(0, 6));
    } catch {
      setPhotoHint("Could not process one of the selected image files.");
    } finally {
      setCheckingPhoto(false);
    }
  }

  async function addPhotoUrl(): Promise<string[] | null> {
    const trimmed = photoInput.trim();
    if (!trimmed) return photos;
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      setPhotoHint("Photo URL must begin with http:// or https://");
      return null;
    }
    if (photos.length >= 6) {
      setPhotoHint("You can add up to 6 photos");
      return null;
    }

    setCheckingPhoto(true);
    setPhotoHint("");
    const ok = await checkImageLoadable(trimmed);
    setCheckingPhoto(false);

    if (!ok) {
      setPhotoHint(
        "That link is a webpage or blocked image rather than a direct image file. Right-click the photo and select 'Copy image address' (e.g., images.unsplash.com/...), or upload a photo file above."
      );
      return null;
    }

    const nextPhotos = [...photos, trimmed];
    setPhotos(nextPhotos);
    setPhotoInput("");
    return nextPhotos;
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setPhotoHint("");

    let finalPhotos = photos;
    if (photoInput.trim()) {
      const resolved = await addPhotoUrl();
      if (!resolved) {
        return;
      }
      finalPhotos = resolved;
    }

    setLoading(true);

    try {
      const payload = {
        title,
        description,
        listingType,
        houseCategory,
        gender,
        city,
        locality,
        monthlyRent: Number(monthlyRent),
        securityDeposit: Number(securityDeposit),
        maintenance: Number(maintenance),
        furnishing,
        bedrooms: Number(bedrooms),
        bathrooms: Number(bathrooms),
        floorInfo,
        bedCount: listingType === "WHOLE_HOUSE" ? 1 : Number(bedCount),
        photos: finalPhotos,
        ...(mode === "edit" ? { status } : {}),
      };

      const endpoint =
        mode === "create"
          ? "/api/listings"
          : `/api/listings/${merged.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save listing");
        return;
      }

      router.push("/dashboard/owner");
      router.refresh();
    } catch {
      setError("Network error while saving listing.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error ? (
        <div className="rounded-xl border border-[#E8C5BA] bg-[#F8EAE5] px-4 py-3 text-sm text-[#8F3D26]">
          {error}
        </div>
      ) : null}

      {/* Type & Gender Rules */}
      <section className="rounded-2xl border border-[#E4DDD0] bg-white p-6 space-y-5">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1C201D]">
            Property type &amp; tenant rules
          </h2>
          <p className="mt-1 text-xs text-[#5E645D]">
            Every listing has a single gender preference enforced on the server.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Listing Type
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setListingType("WHOLE_HOUSE")}
                className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  listingType === "WHOLE_HOUSE"
                    ? "border-[#193B32] bg-[#E6EFE9]"
                    : "border-[#E4DDD0] bg-[#FAF8F4]"
                }`}
              >
                <p className="text-sm font-semibold text-[#1C201D]">Whole House</p>
                <p className="text-[11px] text-[#5E645D]">Rented as a single unit</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setListingType("HOSTEL_BED");
                  setHouseCategory("PG_HOSTEL");
                  if (!gender) setGender("BOYS");
                }}
                className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  listingType === "HOSTEL_BED"
                    ? "border-[#193B32] bg-[#E6EFE9]"
                    : "border-[#E4DDD0] bg-[#FAF8F4]"
                }`}
              >
                <p className="text-sm font-semibold text-[#1C201D]">Hostel Bed</p>
                <p className="text-[11px] text-[#5E645D]">Track vacant bed count</p>
              </button>
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Gender Preference {listingType === "HOSTEL_BED" ? "(Required)" : "(Optional)"}
            </span>
            <div
              className={`mt-2 grid gap-2.5 ${
                listingType === "WHOLE_HOUSE" ? "grid-cols-3" : "grid-cols-2"
              }`}
            >
              {listingType === "WHOLE_HOUSE" ? (
                <button
                  type="button"
                  onClick={() => setGender(null)}
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    gender === null
                      ? "border-[#193B32] bg-[#E6EFE9]"
                      : "border-[#E4DDD0] bg-[#FAF8F4]"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#1C201D]">Anyone</p>
                  <p className="text-[11px] text-[#5E645D]">No restriction</p>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setGender("BOYS")}
                className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  gender === "BOYS"
                    ? "border-[#193B32] bg-[#E6EFE9]"
                    : "border-[#E4DDD0] bg-[#FAF8F4]"
                }`}
              >
                <p className="text-sm font-semibold text-[#1C201D]">Boys</p>
                <p className="text-[11px] text-[#5E645D]">Male tenants</p>
              </button>
              <button
                type="button"
                onClick={() => setGender("GIRLS")}
                className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  gender === "GIRLS"
                    ? "border-[#193B32] bg-[#E6EFE9]"
                    : "border-[#E4DDD0] bg-[#FAF8F4]"
                }`}
              >
                <p className="text-sm font-semibold text-[#1C201D]">Girls</p>
                <p className="text-[11px] text-[#5E645D]">Female tenants</p>
              </button>
            </div>
          </div>
        </div>

        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
            Property Category
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setHouseCategory(opt.value)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  houseCategory === opt.value
                    ? "border border-[#193B32] bg-[#E6EFE9] text-[#193B32]"
                    : "border border-[#E4DDD0] bg-[#FAF8F4] text-[#5E645D]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {listingType === "HOSTEL_BED" ? (
          <label className="block max-w-xs">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Available Beds Count
            </span>
            <input
              type="number"
              min={1}
              max={100}
              required
              value={bedCount}
              onChange={(e) => setBedCount(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
            />
          </label>
        ) : null}
      </section>

      {/* Location & Details */}
      <section className="rounded-2xl border border-[#E4DDD0] bg-white p-6 space-y-5">
        <h2 className="font-serif text-2xl font-medium text-[#1C201D]">
          Location &amp; layout details
        </h2>

        <label className="block">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
            Listing Headline
          </span>
          <input
            type="text"
            required
            minLength={5}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., 1 BHK near Cyber Towers, Madhapur"
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              City
            </span>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Hyderabad"
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Locality / Area
            </span>
            <input
              type="text"
              required
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="Madhapur"
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Furnishing
            </span>
            <select
              value={furnishing}
              onChange={(e) =>
                setFurnishing(e.target.value as ListingFormValues["furnishing"])
              }
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
            >
              <option value="FURNISHED">Furnished</option>
              <option value="SEMI_FURNISHED">Semi-furnished</option>
              <option value="UNFURNISHED">Unfurnished</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Bedrooms / Beds
            </span>
            <input
              type="number"
              min={1}
              max={10}
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Bathrooms
            </span>
            <input
              type="number"
              min={1}
              max={10}
              value={bathrooms}
              onChange={(e) => setBathrooms(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Floor (optional)
            </span>
            <input
              type="text"
              value={floorInfo}
              onChange={(e) => setFloorInfo(e.target.value)}
              placeholder="Ground floor"
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
            />
          </label>
        </div>

        <label className="block">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
            Description &amp; House Notes (optional)
          </span>
          <textarea
            rows={3}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mention water timings, Wi-Fi, metro distance, food options, or curfew rules..."
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
          />
        </label>
      </section>

      {/* Transparent Cost Breakdown */}
      <section className="rounded-2xl border border-[#E4DDD0] bg-white p-6 space-y-5">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1C201D]">
            Transparent cost breakdown
          </h2>
          <p className="mt-1 text-xs text-[#5E645D]">
            Tenants see the full move-in cost upfront before booking.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              {listingType === "HOSTEL_BED" ? "Rent per bed / month (₹)" : "Monthly Rent (₹)"}
            </span>
            <input
              type="number"
              required
              min={500}
              value={monthlyRent}
              onChange={(e) => setMonthlyRent(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Security Deposit (₹)
            </span>
            <input
              type="number"
              required
              min={0}
              value={securityDeposit}
              onChange={(e) => setSecurityDeposit(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Monthly Maintenance (₹)
            </span>
            <input
              type="number"
              required
              min={0}
              value={maintenance}
              onChange={(e) => setMaintenance(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm font-medium text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D4E2DA] bg-[#EEF4F0] px-4 py-3.5">
          <div>
            <p className="text-xs font-semibold text-[#193B32]">
              Initial move-in amount shown to tenants
            </p>
            <p className="text-[11px] text-[#4C655B]">
              First month rent + security deposit + maintenance
            </p>
          </div>
          <p className="font-serif text-2xl font-medium text-[#193B32]">
            {formatINR(initialTotal)}
          </p>
        </div>
      </section>

      {/* Photos (upload or direct image URL) */}
      <section className="rounded-2xl border border-[#E4DDD0] bg-white p-6 space-y-4">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1C201D]">
            Property photos (optional)
          </h2>
          <p className="mt-1 text-xs text-[#5E645D]">
            Upload photos from your device or paste a direct image URL (up to 6
            photos). If left blank, Side Street displays an architectural card.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 rounded-xl border border-[#193B32] bg-[#193B32] px-4 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer">
            <Upload className="h-3.5 w-3.5" />
            <span>{checkingPhoto ? "Processing..." : "Upload photos from device"}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={checkingPhoto || photos.length >= 6}
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
          <span className="text-[11px] text-[#767B73]">
            JPG, PNG or WebP · auto-compressed
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="url"
            value={photoInput}
            onChange={(e) => {
              setPhotoInput(e.target.value);
              if (photoHint) setPhotoHint("");
            }}
            placeholder="Or paste direct image URL (e.g. https://images.unsplash.com/photo-...)"
            className="flex-1 rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32] focus:bg-white"
          />
          <button
            type="button"
            disabled={checkingPhoto}
            onClick={() => void addPhotoUrl()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#193B32] bg-[#E6EFE9] px-4 py-2.5 text-xs font-semibold text-[#193B32] hover:bg-[#d8e6dd] transition-colors cursor-pointer disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            {checkingPhoto ? "Checking..." : "Add URL"}
          </button>
        </div>

        {photoHint ? (
          <div className="rounded-xl border border-[#E5D6B8] bg-[#F4ECDB] px-3.5 py-2.5 text-xs text-[#6E511E]">
            {photoHint}
          </div>
        ) : null}

        {photos.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((url, idx) => (
              <div
                key={`${idx}-${url.slice(0, 32)}`}
                className="group relative overflow-hidden rounded-xl border border-[#E4DDD0] bg-[#FAF8F4]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Property photo ${idx + 1}`}
                  className="h-28 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(idx)}
                  aria-label="Remove photo"
                  className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-[#8F3D26] shadow-sm hover:bg-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {mode === "edit" ? (
        <section className="rounded-2xl border border-[#E4DDD0] bg-white p-6">
          <label className="block max-w-xs">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#767B73]">
              Listing Status
            </span>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "AVAILABLE" | "RENTED" | "HIDDEN")
              }
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] px-3.5 py-2.5 text-sm text-[#1C201D] outline-none focus:border-[#193B32]"
            >
              <option value="AVAILABLE">Available (visible in search)</option>
              <option value="HIDDEN">Hidden (paused)</option>
              <option value="RENTED">Rented</option>
            </select>
          </label>
        </section>
      ) : null}

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard/owner")}
          className="rounded-full border border-[#DDD5C7] bg-white px-5 py-2.5 text-sm font-medium text-[#5E645D] hover:text-[#1C201D] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="rounded-full bg-[#193B32] px-6 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#122B24] transition-colors cursor-pointer disabled:opacity-60"
        >
          {loading
            ? "Saving..."
            : mode === "create"
              ? "Publish listing"
              : "Save changes"}
        </button>
      </div>
    </form>
  );
}
