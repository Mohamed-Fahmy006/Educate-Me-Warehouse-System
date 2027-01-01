'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Box,
  MapPin,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { LoginView } from '@/components/LoginView';
import { useInventory } from '@/context/InventoryContext';
import { itemFormSchema, validateImageFile } from '@/lib/validation/schemas';
import type { InventoryItem, ItemCategory, ItemCondition, PhysicalPropertyTag } from '@/types/database';

const PROPERTY_OPTIONS: PhysicalPropertyTag[] = [
  'fragile',
  'heavy',
  'temperature_sensitive',
  'optical',
  'battery_operated',
];

export default function CatalogPage() {
  const { user, t, items, warehouses, createItem, updateItem, archiveItem } = useInventory();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ItemCategory>('all');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ItemCategory>('durable_asset');
  const [quantityTotal, setQuantityTotal] = useState(1);
  const [quantityAvailable, setQuantityAvailable] = useState(1);
  const [minThreshold, setMinThreshold] = useState(3);
  const [storageLocation, setStorageLocation] = useState('Zone-B-Shelf-1');
  const [condition, setCondition] = useState<ItemCondition>('new');
  const [isReusable, setIsReusable] = useState(true);
  const [color, setColor] = useState('');
  const [itemGuidelines, setItemGuidelines] = useState('');
  const [physicalProperties, setPhysicalProperties] = useState<PhysicalPropertyTag[]>([]);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const whMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w])), [warehouses]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.storage_location.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [items, categoryFilter, search]);

  if (!user) return <LoginView />;

  const isOfficer = user.role === 'inventory_officer';

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!user.warehouse_id) return;

    const parsed = itemFormSchema.safeParse({
      name,
      description,
      category,
      quantity_total: quantityTotal,
      quantity_available: quantityAvailable,
      min_threshold: minThreshold,
      color,
      physical_properties: physicalProperties,
      condition,
      is_reusable: isReusable,
      storage_location: storageLocation,
      item_guidelines: itemGuidelines,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid item data.');
      return;
    }

    createItem({
      warehouse_id: user.warehouse_id,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      category: parsed.data.category,
      quantity_total: parsed.data.quantity_total,
      quantity_available: parsed.data.quantity_available,
      min_threshold: parsed.data.min_threshold,
      color: parsed.data.color ?? null,
      physical_properties: parsed.data.physical_properties,
      condition: parsed.data.condition,
      is_reusable: parsed.data.is_reusable,
      storage_location: parsed.data.storage_location,
      photo_url: photoPreview,
      item_guidelines: parsed.data.item_guidelines ?? null,
    });

    setShowAddModal(false);
    setName('');
    setDescription('');
    setPhotoPreview(null);
    setPhysicalProperties([]);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">{t.catalog.title}</h1>
            <p className="text-xs text-slate-300 mt-0.5">{t.catalog.subtitle}</p>
          </div>
          {isOfficer && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#48F5C4] text-[#101828] font-semibold text-xs px-4 py-2.5 hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.catalog.addItem}</span>
            </button>
          )}
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              className="touch-target w-full rounded-lg bg-[#344861] border border-[#455D7A] pl-10 pr-4 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#48F5C4]"
            />
          </div>
          <div className="flex gap-2">
            {(
              [
                { id: 'all', label: t.catalog.all },
                { id: 'consumable', label: t.catalog.consumables },
                { id: 'durable_asset', label: t.catalog.durableAssets },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`touch-target px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  categoryFilter === tab.id
                    ? 'bg-[#48F5C4] text-[#101828]'
                    : 'bg-[#344861] text-slate-200 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Catalog Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const wh = whMap.get(item.warehouse_id);
            const isLow = item.quantity_available <= item.min_threshold;
            return (
              <div
                key={item.id}
                className="bg-[#344861] rounded-xl p-5 border border-[#455D7A] flex flex-col justify-between gap-4 hover:border-[#48F5C4]/50 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-[#101828] text-[#48F5C4]">
                      {t.categories[item.category]}
                    </span>
                    <span className="text-[11px] font-medium text-slate-300" dir="ltr">
                      {wh?.code ?? 'BR'} · {item.storage_location}
                    </span>
                  </div>

                  <h2 className="text-base font-semibold text-white mt-3">{item.name}</h2>
                  <p className="text-xs text-slate-300 mt-1 line-clamp-2">
                    {item.description ?? t.catalog.noSpecs}
                  </p>

                  {item.physical_properties.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {item.physical_properties.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-amber-950/60 text-amber-200 border border-amber-500/40"
                        >
                          {t.properties[tag]}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#455D7A] flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-300">
                      {t.catalog.available}:{' '}
                      <span className={`font-bold ${isLow ? 'text-amber-300' : 'text-[#48F5C4]'}`}>
                        {item.quantity_available}
                      </span>{' '}
                      / {item.quantity_total}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {t.catalog.condition}: {t.conditions[item.condition]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="touch-target px-3 py-1.5 rounded-lg bg-[#101828] hover:bg-[#101828]/80 text-xs font-semibold text-[#48F5C4] cursor-pointer"
                  >
                    {t.catalog.details}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Item Detail Modal */}
        {selectedItem && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
            onClick={() => setSelectedItem(null)}
          >
            <div
              className="bg-[#344861] rounded-2xl max-w-lg w-full p-6 border border-[#455D7A] space-y-4 drawer-transition"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-[#48F5C4] uppercase">
                    {t.categories[selectedItem.category]}
                  </span>
                  <h3 className="text-lg font-bold text-white mt-0.5">{selectedItem.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Close modal"
                  className="touch-target flex items-center justify-center rounded-lg bg-[#101828] text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedItem.photo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedItem.photo_url}
                  alt={selectedItem.name}
                  className="w-full h-44 object-cover rounded-xl border border-[#455D7A]"
                />
              )}

              <p className="text-sm text-slate-200">{selectedItem.description}</p>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#101828] rounded-xl p-4">
                <div>
                  <p className="text-slate-400">{t.catalog.stockAvailable}</p>
                  <p className="text-white font-semibold mt-0.5">
                    {selectedItem.quantity_available} / {selectedItem.quantity_total}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">{t.catalog.storageZone}</p>
                  <p className="text-white font-semibold mt-0.5 flex items-center gap-1" dir="ltr">
                    <MapPin className="w-3.5 h-3.5 text-[#48F5C4]" />
                    {selectedItem.storage_location}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">{t.catalog.condition}</p>
                  <p className="text-white font-semibold mt-0.5">
                    {t.conditions[selectedItem.condition]}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">{t.catalog.reusable}</p>
                  <p className="text-white font-semibold mt-0.5">
                    {selectedItem.is_reusable ? t.catalog.reusableYes : t.catalog.reusableNo}
                  </p>
                </div>
              </div>

              {selectedItem.item_guidelines && (
                <div className="rounded-xl bg-[#101828] border border-[#48F5C4]/40 p-3.5 text-xs text-slate-200">
                  <p className="font-semibold text-[#48F5C4] mb-1">{t.catalog.handlingRules}</p>
                  <p>{selectedItem.item_guidelines}</p>
                </div>
              )}

              {isOfficer && (
                <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#455D7A]">
                  <button
                    type="button"
                    onClick={() => {
                      updateItem(selectedItem.id, {
                        condition: selectedItem.condition === 'damaged' ? 'used_good' : 'damaged',
                      });
                      setSelectedItem(null);
                    }}
                    className="touch-target px-3 py-2 rounded-lg bg-[#101828] text-xs font-medium text-amber-300 hover:bg-[#101828]/80 cursor-pointer"
                  >
                    {t.catalog.toggleQuarantine}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      archiveItem(selectedItem.id);
                      setSelectedItem(null);
                    }}
                    className="touch-target inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-950/60 border border-red-500/40 text-xs font-medium text-red-200 cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>{t.catalog.archiveItem}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Add Item Modal (Inventory Officer only) */}
        {showAddModal && isOfficer && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setShowAddModal(false)}
          >
            <form
              onSubmit={handleCreateItem}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#344861] rounded-2xl max-w-xl w-full p-6 border border-[#455D7A] space-y-4 my-8"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Box className="w-5 h-5 text-[#48F5C4]" />
                  <span>{t.catalog.registerTitle}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="touch-target flex items-center justify-center rounded-lg bg-[#101828] text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-200 mb-1">{t.catalog.itemName}</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-200 mb-1">{t.catalog.category}</label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const val = e.target.value as ItemCategory;
                      setCategory(val);
                      setIsReusable(val === 'durable_asset');
                    }}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                  >
                    <option value="durable_asset">{t.categories.durable_asset}</option>
                    <option value="consumable">{t.categories.consumable}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-200 mb-1">
                    {t.catalog.storageZoneLabel}
                  </label>
                  <input
                    required
                    value={storageLocation}
                    onChange={(e) => setStorageLocation(e.target.value)}
                    placeholder="Zone-B-Shelf-2"
                    className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-200 mb-1">{t.catalog.totalQty}</label>
                  <input
                    type="number"
                    min={0}
                    value={quantityTotal}
                    onChange={(e) => setQuantityTotal(Number(e.target.value))}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-200 mb-1">
                    {t.catalog.availableQty}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={quantityAvailable}
                    onChange={(e) => setQuantityAvailable(Number(e.target.value))}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-200 mb-1">
                    {t.catalog.safetyThreshold}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(Number(e.target.value))}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-200 mb-1">{t.catalog.condition}</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as ItemCondition)}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                  >
                    <option value="new">{t.conditions.new}</option>
                    <option value="used_good">{t.conditions.used_good}</option>
                    <option value="used_fair">{t.conditions.used_fair}</option>
                    <option value="damaged">{t.conditions.damaged}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-200 mb-1">{t.catalog.colorTag}</label>
                  <input
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-200 mb-1">
                    {t.catalog.physicalProps}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PROPERTY_OPTIONS.map((prop) => {
                      const active = physicalProperties.includes(prop);
                      return (
                        <button
                          key={prop}
                          type="button"
                          onClick={() =>
                            setPhysicalProperties((prev) =>
                              active ? prev.filter((p) => p !== prop) : [...prev, prop]
                            )
                          }
                          className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                            active
                              ? 'bg-[#48F5C4] text-[#101828]'
                              : 'bg-[#101828] text-slate-300'
                          }`}
                        >
                          {t.properties[prop]}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-200 mb-1">
                    {t.catalog.handlingGuidelines}
                  </label>
                  <textarea
                    rows={2}
                    value={itemGuidelines}
                    onChange={(e) => setItemGuidelines(e.target.value)}
                    className="w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-200 mb-1">{t.catalog.refPhoto}</label>
                  <label className="touch-target flex items-center gap-2 rounded-lg bg-[#101828] border border-dashed border-[#455D7A] px-3 py-2 text-xs text-slate-300 cursor-pointer">
                    <Upload className="w-4 h-4 text-[#48F5C4]" />
                    <span>{photoPreview ? t.catalog.photoSelected : t.catalog.uploadPhoto}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {formError && (
                <div className="rounded-lg bg-red-950/60 border border-red-400/50 p-2.5 text-xs text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="touch-target px-4 py-2 rounded-lg bg-[#101828] text-xs font-medium text-slate-300 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="touch-target px-4 py-2 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
                >
                  {t.catalog.saveItem}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
