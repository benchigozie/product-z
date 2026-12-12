'use client';

import { useState } from 'react';

export function Step1Details({
  initialData,
  onSubmit,
  onBack,
  editMode = false,
}: {
  initialData: any;
  onSubmit: (data: any) => void;
  onBack: () => void;
  editMode?: boolean;
}) {
  const [form, setForm] = useState({
    title: initialData.title || '',
    description: initialData.description || '',
    kind: initialData.kind || 'RENT',
    displayLocation: initialData.displayLocation || '',
    address: initialData.address || '',
    bedrooms: initialData.bedrooms || 1,
    bathrooms: initialData.bathrooms || 1,
    priceNaira: initialData.priceNaira || '',
    period: initialData.period || 'YEARLY',
    isExistingProperty: initialData.isExistingProperty || false,
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-primary-text">
          {editMode ? 'Edit details' : 'Listing details'}
        </h2>
        <p className="mt-1 text-sm text-secondary-text">
          {editMode
            ? 'Update the listing title, description, or price. Property location cannot be changed.'
            : 'Provide the core information for tenants.'}
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Listing Type</label>
            <select
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value as any })}
              disabled={editMode}
              className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-secondary-text"
            >
              <option value="RENT">For Rent</option>
              <option value="SALE">For Sale</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Location (Area, City)
            </label>
            <input
              type="text"
              required
              value={form.displayLocation}
              onChange={(e) =>
                setForm({ ...form, displayLocation: e.target.value })
              }
              disabled={editMode}
              placeholder="e.g. Lekki Phase 1, Lagos"
              className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-secondary-text"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Street Address (for matching)
          </label>
          <input
            type="text"
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            disabled={editMode}
            placeholder="e.g. 12 Admiralty Way"
            className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-secondary-text"
          />
          {editMode && (
            <p className="mt-1 text-xs text-secondary-text">
              Address cannot be changed after the listing is created.
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Listing Title</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. 3-bed flat in Lekki Phase 1"
            className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Description</label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe the property, nearby amenities, etc."
            className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Bedrooms</label>
            <input
              type="number"
              min="1"
              required
              value={form.bedrooms}
              onChange={(e) =>
                setForm({ ...form, bedrooms: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Bathrooms</label>
            <input
              type="number"
              min="1"
              required
              value={form.bathrooms}
              onChange={(e) =>
                setForm({ ...form, bathrooms: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Price (₦)</label>
            <input
              type="number"
              required
              value={form.priceNaira}
              onChange={(e) =>
                setForm({ ...form, priceNaira: e.target.value })
              }
              placeholder="e.g. 4500000"
              className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Period</label>
            <select
              value={form.period}
              onChange={(e) =>
                setForm({ ...form, period: e.target.value as any })
              }
              className="w-full rounded-lg border border-outline-color p-2.5 text-sm outline-none focus:border-primary"
            >
              <option value="YEARLY">Per Year</option>
              <option value="MONTHLY">Per Month</option>
              <option value="TOTAL">Total (Sale)</option>
            </select>
          </div>
        </div>

        {!editMode && (
          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="existing-prop"
              checked={form.isExistingProperty}
              onChange={(e) =>
                setForm({ ...form, isExistingProperty: e.target.checked })
              }
              className="h-4 w-4 rounded border-outline-color text-primary focus:ring-primary"
            />
            <label
              htmlFor="existing-prop"
              className="text-sm font-medium text-primary-text"
            >
              This property is already on Product Z (I want to attach to it)
            </label>
          </div>
        )}
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onBack}
          className="rounded-full px-6 py-2.5 text-sm font-semibold text-secondary-text hover:text-primary-text"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 rounded-full bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          {editMode ? 'Continue to photos' : 'Next'}
        </button>
      </div>
    </form>
  );
}