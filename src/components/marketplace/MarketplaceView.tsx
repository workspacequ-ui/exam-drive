import React, { useState, useEffect, useMemo } from 'react';
import { MarketplaceConfig, ProdukMarketplace } from '../../types';
import {
  ShoppingBag,
  ExternalLink,
  Store,
  Edit3,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Search,
  Globe,
  MapPin,
  Tag,
  RefreshCw,
  Maximize2,
  Package,
  Sparkles,
  Link2,
  Check,
  X,
  ShieldCheck,
  MessageCircle,
  Image as ImageIcon,
  Clock,
  LayoutGrid,
  List,
  ArrowUpDown,
} from 'lucide-react';
import { formatRupiah } from '../../lib/utils';

interface MarketplaceViewProps {
  isAdmin?: boolean;
}

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({ isAdmin = false }) => {
  const [config, setConfig] = useState<MarketplaceConfig>({
    nama_toko: 'Toko Sekolah & Koperasi Siswa CBT',
    deskripsi_toko: 'Pusat belanja kebutuhan sekolah, seragam, modul latihan ujian, alat tulis, dan karya kewirausahaan siswa.',
    banner_url: 'https://images.unsplash.com/photo-1556742049-0a670f4a4591?auto=format&fit=crop&q=80&w=1200',
    link_toko: 'https://tokopedia.com',
    whatsapp_kontak: '6281234567890',
    lokasi: 'Gedung Koperasi & Kantin Sekolah Lantai 1',
    kategori_list: ['Seragam', 'Modul Pembelajaran', 'Alat Tulis', 'Atribut Sekolah', 'Lainnya'],
    produk_list: [],
  });

  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showIframePreview, setShowIframePreview] = useState(false);

  // Filter, Search, Sort & View states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc' | 'stock-desc'>('default');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Category Edit Modal State
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [editingCatIndex, setEditingCatIndex] = useState<number | null>(null);
  const [editingCatValue, setEditingCatValue] = useState('');

  // Product modal / Form state for Admin
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [prodForm, setProdForm] = useState<Partial<ProdukMarketplace>>({
    nama: '',
    harga: 0,
    deskripsi: '',
    kategori: 'Seragam',
    foto_url: '',
    link_pembelian: '',
    stok: 10,
  });

  // Fetch marketplace data
  const fetchMarketplace = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/marketplace');
      if (res.ok) {
        const data = await res.json();
        setConfig(data);
      }
    } catch (err) {
      console.error('Error loading marketplace:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarketplace();
  }, []);

  // Save Config to Server
  const handleSaveConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    setStatusMsg(null);

    try {
      const res = await fetch('/api/marketplace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });

      if (!res.ok) throw new Error('Gagal memperbarui informasi toko');

      const data = await res.json();
      setConfig(data.marketplace);
      setStatusMsg({ type: 'success', text: 'Pengaturan toko & kategori produk berhasil disimpan!' });
      setShowEditForm(false);
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Gagal menyimpan data.' });
    } finally {
      setIsSaving(false);
    }
  };

  // Categories list
  const defaultCategories = ['Seragam', 'Modul Pembelajaran', 'Alat Tulis', 'Atribut Sekolah', 'Lainnya'];
  const activeKategoriList = config.kategori_list && config.kategori_list.length > 0
    ? config.kategori_list
    : defaultCategories;

  const usedInProducts = config.produk_list.map((p) => p.kategori || 'Lainnya');
  const allUniqueCategories = Array.from(new Set([...activeKategoriList, ...usedInProducts]));
  const categories = ['Semua', ...allUniqueCategories];

  // Category item counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Semua: config.produk_list.length,
    };
    config.produk_list.forEach((p) => {
      const cat = p.kategori || 'Lainnya';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [config.produk_list]);

  // Category Handlers
  const handleAddCategory = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    if (activeKategoriList.includes(trimmed)) {
      setNewCatName('');
      return;
    }

    const updatedList = [...activeKategoriList, trimmed];
    const newConfig = { ...config, kategori_list: updatedList };
    setConfig(newConfig);
    setNewCatName('');

    if (isAdmin) {
      fetch('/api/marketplace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newConfig),
      });
    }
  };

  const handleRenameCategory = (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || oldName === trimmed) {
      setEditingCatIndex(null);
      return;
    }

    const updatedCategories = activeKategoriList.map((c) => (c === oldName ? trimmed : c));
    const updatedProducts = config.produk_list.map((prod) =>
      prod.kategori === oldName ? { ...prod, kategori: trimmed } : prod
    );

    const newConfig = { ...config, kategori_list: updatedCategories, produk_list: updatedProducts };
    setConfig(newConfig);

    if (selectedCategory === oldName) {
      setSelectedCategory(trimmed);
    }

    setEditingCatIndex(null);

    if (isAdmin) {
      fetch('/api/marketplace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newConfig),
      });
    }
  };

  const handleDeleteCategory = (catName: string) => {
    if (!window.confirm(`Hapus kategori "${catName}" dari daftar kategori toko?`)) return;

    const updatedCategories = activeKategoriList.filter((c) => c !== catName);
    const newConfig = { ...config, kategori_list: updatedCategories };
    setConfig(newConfig);

    if (selectedCategory === catName) {
      setSelectedCategory('Semua');
    }

    if (isAdmin) {
      fetch('/api/marketplace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newConfig),
      });
    }
  };

  // Add or Edit Product
  const handleOpenAddProduct = () => {
    setEditingProductId(null);
    setIsCustomCategory(false);
    setProdForm({
      nama: '',
      harga: 25000,
      deskripsi: '',
      kategori: allUniqueCategories[0] || 'Seragam',
      foto_url: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=600',
      link_pembelian: config.link_toko || 'https://tokopedia.com',
      stok: 20,
    });
    setShowProductModal(true);
  };

  const handleOpenEditProduct = (prod: ProdukMarketplace) => {
    setEditingProductId(prod.id);
    const isCustom = !allUniqueCategories.includes(prod.kategori || '');
    setIsCustomCategory(isCustom);
    setProdForm(prod);
    setShowProductModal(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodForm.nama || !prodForm.harga) return;

    let updatedList = [...config.produk_list];
    const catToSave = prodForm.kategori?.trim() || 'Lainnya';

    // Auto-add new category to kategori_list if not present
    let updatedKategoriList = [...activeKategoriList];
    if (!updatedKategoriList.includes(catToSave)) {
      updatedKategoriList.push(catToSave);
    }

    if (editingProductId) {
      updatedList = updatedList.map((p) =>
        p.id === editingProductId ? ({ ...p, ...prodForm, kategori: catToSave } as ProdukMarketplace) : p
      );
    } else {
      const newProd: ProdukMarketplace = {
        id: `prod-${Date.now()}`,
        nama: prodForm.nama || 'Produk Baru',
        harga: Number(prodForm.harga) || 0,
        deskripsi: prodForm.deskripsi || '',
        kategori: catToSave,
        foto_url: prodForm.foto_url || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=600',
        link_pembelian: prodForm.link_pembelian || config.link_toko,
        stok: Number(prodForm.stok) || 0,
      };
      updatedList.unshift(newProd);
    }

    const newConfig = { ...config, kategori_list: updatedKategoriList, produk_list: updatedList };
    setConfig(newConfig);
    setShowProductModal(false);

    // Auto save if Admin
    if (isAdmin) {
      fetch('/api/marketplace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newConfig),
      });
    }
  };

  const handleDeleteProduct = (id: string) => {
    if (!window.confirm('Hapus produk ini dari marketplace toko?')) return;
    const updatedList = config.produk_list.filter((p) => p.id !== id);
    const newConfig = { ...config, produk_list: updatedList };
    setConfig(newConfig);

    if (isAdmin) {
      fetch('/api/marketplace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newConfig),
      });
    }
  };

  // Filtered and Sorted products
  const filteredProducts = useMemo(() => {
    let list = config.produk_list.filter((prod) => {
      const matchSearch =
        prod.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (prod.deskripsi && prod.deskripsi.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (prod.kategori && prod.kategori.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchCat = selectedCategory === 'Semua' || prod.kategori === selectedCategory;
      return matchSearch && matchCat;
    });

    if (sortBy === 'price-asc') {
      list.sort((a, b) => (a.harga || 0) - (b.harga || 0));
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => (b.harga || 0) - (a.harga || 0));
    } else if (sortBy === 'name-asc') {
      list.sort((a, b) => (a.nama || '').localeCompare(b.nama || ''));
    } else if (sortBy === 'name-desc') {
      list.sort((a, b) => (b.nama || '').localeCompare(a.nama || ''));
    } else if (sortBy === 'stock-desc') {
      list.sort((a, b) => (b.stok || 0) - (a.stok || 0));
    }

    return list;
  }, [config.produk_list, searchTerm, selectedCategory, sortBy]);

  if (loading) {
    return (
      <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
        <p className="text-xs font-extrabold text-slate-600">Memuat Marketplace & Toko Sekolah...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* ======================================================== */}
      {/* INFORMASI TOKO & AKSI TOKO (SATU GROUP DENGAN ICON-ONLY) */}
      {/* ======================================================== */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        {/* Top Row: Store Identity (Left) & Icon Action Buttons (Right) */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          
          {/* Left: Store Profile Avatar & Info */}
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {config.nama_toko}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-[11px] font-black">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  Official Store
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5 leading-relaxed">
                {config.deskripsi_toko}
              </p>
            </div>
          </div>

          {/* Right: Icon-Only Action Buttons Group */}
          <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
            {/* 1. Kunjungi Toko Online (Icon Only) */}
            {config.link_toko && (
              <a
                href={config.link_toko}
                target="_blank"
                rel="noopener noreferrer"
                title="Kunjungi Toko Online (Buka di Tab Baru)"
                aria-label="Kunjungi Toko Online"
                className="p-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl shadow-xs hover:shadow-md shadow-blue-500/20 transition-all flex items-center justify-center cursor-pointer group"
              >
                <ShoppingBag className="w-4 h-4 group-hover:scale-110 transition-transform" />
              </a>
            )}

            {/* 2. Buka Web Toko / Embedded Webview (Icon Only) */}
            {config.link_toko && (
              <button
                type="button"
                onClick={() => setShowIframePreview(!showIframePreview)}
                title={showIframePreview ? 'Tutup Tampilan Web Toko' : 'Buka Tampilan Web Toko'}
                aria-label="Buka Web Toko"
                className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                  showIframePreview
                    ? 'bg-blue-50 text-blue-600 border-blue-300 ring-2 ring-blue-500/20'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 hover:text-blue-600'
                }`}
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            )}

            {/* 3. Tambah Produk (Icon Only - Admin) */}
            {isAdmin && (
              <button
                type="button"
                onClick={handleOpenAddProduct}
                title="Tambah Produk Baru"
                aria-label="Tambah Produk Baru"
                className="p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs hover:shadow-md shadow-emerald-500/20 transition-all cursor-pointer flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}

            {/* 4. Kelola Kategori (Icon Only - Admin) */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowCategoryModal(true)}
                title="Kelola Kategori Produk"
                aria-label="Kelola Kategori Produk"
                className="p-2.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-xl transition-all cursor-pointer flex items-center justify-center"
              >
                <Tag className="w-4 h-4" />
              </button>
            )}

            {/* 5. Atur Informasi Toko (Icon Only - Admin) */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowEditForm(!showEditForm)}
                title={showEditForm ? 'Tutup Pengaturan Toko' : 'Atur Info & Link Toko'}
                aria-label="Atur Informasi Toko"
                className={`p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center ${
                  showEditForm
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <Edit3 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Location, WhatsApp & Store URL Badges */}
        {(config.lokasi || config.whatsapp_kontak || config.link_toko) && (
          <div className="flex items-center gap-2 sm:gap-3 text-xs font-semibold text-slate-600 pt-3 border-t border-slate-100 flex-wrap">
            {config.lokasi && (
              <span className="inline-flex items-center gap-1.5 text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1 rounded-xl">
                <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span className="font-bold">{config.lokasi}</span>
              </span>
            )}

            {config.whatsapp_kontak && (
              <a
                href={`https://wa.me/${config.whatsapp_kontak}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-xl transition-colors cursor-pointer group"
                title="Chat WhatsApp Toko"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600 group-hover:scale-110 transition-transform" />
                <span>WhatsApp: <strong className="font-mono">+{config.whatsapp_kontak}</strong></span>
              </a>
            )}

            {config.link_toko && (
              <span className="inline-flex items-center gap-1.5 text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-xl">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                <span className="font-mono font-bold text-[11px] truncate max-w-[200px]">
                  {config.link_toko.replace(/^https?:\/\//, '')}
                </span>
              </span>
            )}
          </div>
        )}

        {/* Category Navigation Strip Inside the Store Info Group */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-3 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-xs font-black text-slate-400 shrink-0 pr-1">
            <Tag className="w-3.5 h-3.5 text-blue-600" />
            <span>Kategori:</span>
          </div>

          {categories.map((cat) => {
            const count = categoryCounts[cat] || 0;
            const isSelected = selectedCategory === cat;

            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.2 text-xs font-bold rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 font-black'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-2xs'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. PENCARIAN & PENGURUTAN (SEARCH & SORT CONTROLS)      */}
      {/* ======================================================== */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3.5">
        {/* Search Input Bar */}
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Cari nama produk, modul, seragam, dll..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium shadow-2xs"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right Controls: Sort Dropdown + Grid/List View Mode Toggle + Product Counter */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-end flex-wrap">
          <div className="text-xs font-bold text-slate-500 hidden sm:block">
            Menampilkan <span className="text-slate-900 font-black">{filteredProducts.length}</span> dari {config.produk_list.length} produk
          </div>

          {/* Sort Order Selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 border border-slate-200 rounded-xl shadow-2xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="text-xs font-bold text-slate-700 bg-transparent border-0 focus:outline-none cursor-pointer pr-1"
            >
              <option value="default">Urutkan: Default</option>
              <option value="price-asc">Harga: Termurah</option>
              <option value="price-desc">Harga: Termahal</option>
              <option value="name-asc">Nama: A - Z</option>
              <option value="name-desc">Nama: Z - A</option>
              <option value="stock-desc">Stok Terbanyak</option>
            </select>
          </div>

          {/* View Mode Toggle (Grid / List) */}
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
              }`}
              title="Tampilan Kotak (Grid)"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
              }`}
              title="Tampilan Daftar (List)"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between gap-3 shadow-2xs ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        </div>
      )}

      {/* Admin Edit Form Modal / Panel */}
      {isAdmin && showEditForm && (
        <div className="bg-white p-6 rounded-3xl border-2 border-blue-500/30 shadow-lg space-y-5 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl">
                <Link2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Pengaturan Toko & Sisip Link Marketplace Admin
                </h3>
                <p className="text-xs text-slate-500">
                  Ubah tautan toko online (Tokopedia, Shopee, TikTok Shop, WhatsApp Catalog) dan profil toko sekolah
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowEditForm(false)}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              Tutup
            </button>
          </div>

          <form onSubmit={handleSaveConfig} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* URL Link Toko Utama (Disisipkan Admin) */}
              <div className="md:col-span-2 space-y-1.5 p-4 bg-blue-50/60 rounded-2xl border border-blue-200">
                <label className="text-xs font-black text-blue-900 flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-blue-600" />
                  <span>Link / URL Toko Utama Admin (Wajib):</span>
                </label>
                <p className="text-[11px] text-blue-700">
                  Masukkan link toko eksternal tempat siswa belanja (misal: Tokopedia, Shopee, TikTok Shop, WhatsApp Store, Google Form Katalog).
                </p>
                <input
                  type="url"
                  required
                  placeholder="https://tokopedia.com/tokosekolah atau https://wa.me/62812345678"
                  value={config.link_toko}
                  onChange={(e) => setConfig({ ...config, link_toko: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-blue-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold font-mono text-blue-900"
                />
              </div>

              {/* Nama Toko */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700">Nama Toko / Koperasi</label>
                <input
                  type="text"
                  required
                  placeholder="Koperasi Siswa & Toko Sekolah"
                  value={config.nama_toko}
                  onChange={(e) => setConfig({ ...config, nama_toko: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                />
              </div>

              {/* Nomor WhatsApp Kontak */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700">Nomor WhatsApp Admin (Format 628...)</label>
                <input
                  type="text"
                  placeholder="6281234567890"
                  value={config.whatsapp_kontak || ''}
                  onChange={(e) => setConfig({ ...config, whatsapp_kontak: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold font-mono"
                />
              </div>

              {/* Lokasi Fisik */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700">Lokasi Fisik Koperasi di Sekolah</label>
                <input
                  type="text"
                  placeholder="Gedung Koperasi Lantai 1 / Depan Lab IPA"
                  value={config.lokasi || ''}
                  onChange={(e) => setConfig({ ...config, lokasi: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                />
              </div>

              {/* URL Banner Image & Preset Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                    <span>URL Gambar Banner Sampul Toko</span>
                  </label>
                </div>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={config.banner_url || ''}
                  onChange={(e) => setConfig({ ...config, banner_url: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold font-mono"
                />

                {/* Banner Presets */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10px] font-bold text-slate-400">Pilihan Cepat Banner:</span>
                  {[
                    { label: 'Koperasi Modern', url: 'https://images.unsplash.com/photo-1556742049-0a670f4a4591?auto=format&fit=crop&q=80&w=1400' },
                    { label: 'Buku & Alat Tulis', url: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&q=80&w=1400' },
                    { label: 'Seragam & Fashion', url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1400' },
                    { label: 'School Station', url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&q=80&w=1400' },
                  ].map((preset, pIdx) => (
                    <button
                      key={pIdx}
                      type="button"
                      onClick={() => setConfig({ ...config, banner_url: preset.url })}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 text-[10px] font-bold rounded-lg border border-slate-200 transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Thumbnail Preview */}
                {config.banner_url && (
                  <div className="h-16 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative mt-1.5">
                    <img
                      src={config.banner_url}
                      alt="Banner Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1556742049-0a670f4a4591?auto=format&fit=crop&q=80&w=1400';
                      }}
                    />
                    <span className="absolute bottom-1 right-2 px-1.5 py-0.5 bg-black/60 backdrop-blur-xs text-white text-[9px] font-bold rounded">
                      Pratinjau Banner
                    </span>
                  </div>
                )}
              </div>

              {/* Deskripsi Toko */}
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700">Deskripsi Singkat Toko</label>
                <textarea
                  rows={2}
                  placeholder="Keterangan toko atau koperasi sekolah..."
                  value={config.deskripsi_toko}
                  onChange={(e) => setConfig({ ...config, deskripsi_toko: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              {/* Opsi Tampilkan di Sidebar Navigasi */}
              <div className="md:col-span-2 p-3 bg-blue-50/60 rounded-2xl border border-blue-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="tampilkan_di_sidebar"
                    checked={config.tampilkan_di_sidebar ?? false}
                    onChange={(e) => setConfig({ ...config, tampilkan_di_sidebar: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded-md border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <label htmlFor="tampilkan_di_sidebar" className="text-xs font-extrabold text-slate-800 cursor-pointer select-none">
                    Tampilkan Menu Marketplace Toko di Sidebar Navigasi (Siswa & Admin)
                  </label>
                </div>
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg ${config.tampilkan_di_sidebar ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                  {config.tampilkan_di_sidebar ? 'Tampil' : 'Sembunyi'}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded-xl shadow-md shadow-blue-500/20 transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Menyimpan...' : 'Simpan Pengaturan Toko'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Embedded Iframe Preview Section if toggled */}
      {showIframePreview && config.link_toko && (
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-md space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-extrabold text-slate-800">
                Tampilan Embedded Web Toko Admin
              </span>
              <span className="text-[10px] text-slate-400 font-mono truncate max-w-xs">
                ({config.link_toko})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={config.link_toko}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
              >
                <span>Buka Tab Baru</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                onClick={() => setShowIframePreview(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>

          <div className="w-full h-[500px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 relative">
            <iframe
              src={config.link_toko}
              title="Toko Online Admin Preview"
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            />
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PRODUCTS DISPLAY SECTION                                 */}
      {/* ======================================================== */}
      <div>
        {filteredProducts.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
            <Package className="w-12 h-12 text-slate-300 mx-auto" />
            <p className="text-sm font-extrabold text-slate-700">
              Belum ada produk ditemukan pada filter atau kategori ini.
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Coba ganti kata kunci pencarian atau pilih kategori lain pada menu navigasi di header toko.
            </p>
            {isAdmin && (
              <button
                onClick={handleOpenAddProduct}
                className="text-xs font-bold text-blue-600 hover:underline inline-block mt-2 cursor-pointer"
              >
                + Tambah Produk Sekarang
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          /* Grid View Mode */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden hover:shadow-xl hover:border-blue-300 transition-all flex flex-col justify-between group shadow-2xs"
              >
                <div>
                  {/* Product Image */}
                  <div className="h-48 w-full bg-slate-100 relative overflow-hidden">
                    <img
                      src={prod.foto_url || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=600'}
                      alt={prod.nama}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=600';
                      }}
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 bg-slate-900/70 backdrop-blur-md text-white text-[10px] font-extrabold rounded-lg">
                      {prod.kategori || 'Produk'}
                    </div>

                    {/* Stock badge */}
                    <div className="absolute top-3 right-3 px-2.5 py-1 bg-white/95 backdrop-blur-md text-slate-800 text-[10px] font-extrabold rounded-lg shadow-xs">
                      Stok: {prod.stok !== undefined ? prod.stok : 'Tersedia'}
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="p-5 space-y-2">
                    <h3 className="text-sm font-black text-slate-900 line-clamp-1 group-hover:text-blue-600 transition-colors">
                      {prod.nama}
                    </h3>

                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed font-medium">
                      {prod.deskripsi || 'Produk unggulan dari koperasi dan usaha mandiri sekolah.'}
                    </p>

                    <div className="pt-2 flex items-baseline justify-between">
                      <span className="text-base font-black text-blue-700">
                        {formatRupiah(prod.harga)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="p-4 pt-0 space-y-2">
                  <a
                    href={prod.link_pembelian || config.link_toko || 'https://tokopedia.com'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Beli via Toko Online</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>

                  {isAdmin && (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handleOpenEditProduct(prod)}
                        className="text-[11px] font-bold text-slate-600 hover:text-blue-600 flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>

                      <button
                        onClick={() => handleDeleteProduct(prod.id)}
                        className="text-[11px] font-bold text-rose-500 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Hapus
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* List View Mode */
          <div className="space-y-3">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className="bg-white p-4 rounded-3xl border border-slate-200/80 hover:shadow-md hover:border-blue-300 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-100 overflow-hidden shrink-0 relative">
                    <img
                      src={prod.foto_url || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=600'}
                      alt={prod.nama}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=600';
                      }}
                    />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-lg text-[10px] font-black border border-blue-100">
                        {prod.kategori || 'Produk'}
                      </span>
                      <span className="text-[11px] text-slate-500 font-bold">
                        Stok: {prod.stok !== undefined ? prod.stok : 'Tersedia'}
                      </span>
                    </div>

                    <h3 className="text-sm font-black text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                      {prod.nama}
                    </h3>

                    <p className="text-xs text-slate-500 line-clamp-1 max-w-xl font-medium">
                      {prod.deskripsi || 'Produk resmi koperasi dan sekolah.'}
                    </p>

                    <div className="text-base font-black text-blue-700 pt-0.5">
                      {formatRupiah(prod.harga)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0 justify-end">
                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEditProduct(prod)}
                        className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                        title="Edit Produk"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(prod.id)}
                        className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                        title="Hapus Produk"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <a
                    href={prod.link_pembelian || config.link_toko || 'https://tokopedia.com'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Beli Sekarang</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Add/Edit Product for Admin */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Package className="w-5 h-5 text-blue-600" />
                <span>{editingProductId ? 'Edit Produk' : 'Tambah Produk Toko Baru'}</span>
              </h3>
              <button
                onClick={() => setShowProductModal(false)}
                className="text-slate-400 hover:text-slate-600 font-extrabold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Nama Produk</label>
                <input
                  type="text"
                  required
                  placeholder="Batik Sekolah / Modul Ujian"
                  value={prodForm.nama}
                  onChange={(e) => setProdForm({ ...prodForm, nama: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Harga (Rp)</label>
                  <input
                    type="number"
                    required
                    placeholder="125000"
                    value={prodForm.harga}
                    onChange={(e) => setProdForm({ ...prodForm, harga: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Kategori Produk</label>
                  {!isCustomCategory ? (
                    <select
                      value={prodForm.kategori || ''}
                      onChange={(e) => {
                        if (e.target.value === '__custom__') {
                          setIsCustomCategory(true);
                          setProdForm({ ...prodForm, kategori: '' });
                        } else {
                          setProdForm({ ...prodForm, kategori: e.target.value });
                        }
                      }}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {allUniqueCategories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="__custom__">+ Tambah Kategori Baru...</option>
                    </select>
                  ) : (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Nama kategori baru..."
                        value={prodForm.kategori || ''}
                        onChange={(e) => setProdForm({ ...prodForm, kategori: e.target.value })}
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setIsCustomCategory(false)}
                        className="px-2.5 py-1 text-xs bg-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-300 shrink-0 cursor-pointer"
                        title="Kembali ke pilihan list"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Stok Barang</label>
                  <input
                    type="number"
                    placeholder="50"
                    value={prodForm.stok}
                    onChange={(e) => setProdForm({ ...prodForm, stok: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">URL Gambar Produk</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={prodForm.foto_url}
                    onChange={(e) => setProdForm({ ...prodForm, foto_url: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Link Pembelian Produk (Opsional)</label>
                <input
                  type="url"
                  placeholder="Sama dengan link toko jika dikosongkan"
                  value={prodForm.link_pembelian}
                  onChange={(e) => setProdForm({ ...prodForm, link_pembelian: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Deskripsi Produk</label>
                <textarea
                  rows={2}
                  placeholder="Keterangan singkat produk..."
                  value={prodForm.deskripsi}
                  onChange={(e) => setProdForm({ ...prodForm, deskripsi: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded-xl shadow-xs cursor-pointer"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kelola Kategori Produk */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-black text-slate-900">Kelola Kategori Produk</h3>
              </div>
              <button
                onClick={() => setShowCategoryModal(false)}
                className="text-slate-400 hover:text-slate-600 font-extrabold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                Ubah nama kategori atau tambah kategori baru. Mengubah nama kategori akan memperbarui kategori pada seluruh produk terkait secara otomatis.
              </p>

              {/* Input Tambah Baru */}
              <form onSubmit={handleAddCategory} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Kategori baru..."
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-2xs cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah</span>
                </button>
              </form>

              {/* List Kategori */}
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1 scrollbar-thin">
                {activeKategoriList.map((cat, idx) => {
                  const isEditing = editingCatIndex === idx;
                  const productCount = config.produk_list.filter((p) => p.kategori === cat).length;

                  return (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 rounded-2xl border border-slate-200/70 flex items-center justify-between gap-3"
                    >
                      {isEditing ? (
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="text"
                            value={editingCatValue}
                            onChange={(e) => setEditingCatValue(e.target.value)}
                            className="flex-1 px-2.5 py-1 text-xs bg-white border border-blue-500 rounded-lg font-bold"
                            autoFocus
                          />
                          <button
                            onClick={() => handleRenameCategory(cat, editingCatValue)}
                            className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                            title="Simpan nama baru"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingCatIndex(null)}
                            className="p-1.5 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 cursor-pointer"
                            title="Batal"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-800">{cat}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-200 text-slate-600 rounded-md">
                              {productCount} produk
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingCatIndex(idx);
                                setEditingCatValue(cat);
                              }}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              title="Edit nama kategori"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteCategory(cat)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Hapus kategori"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCategoryModal(false)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl shadow-2xs cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
