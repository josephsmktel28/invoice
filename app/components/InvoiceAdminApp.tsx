'use client';

import { useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type Section = 'dashboard' | 'customers' | 'products' | 'invoices' | 'payments' | 'reports' | 'settings';

type Customer = {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  note: string;
};

type Product = {
  id: number;
  name: string;
  price: number;
  unit: string;
  description: string;
};

type Invoice = {
  id: number;
  number: string;
  date: string;
  dueDate: string;
  customer: string;
  status: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
};

type Payment = {
  id: number;
  invoice: string;
  nominal: number;
  date: string;
  method: string;
  note: string;
  proofUrl?: string;
};

type Settings = {
  companyName: string;
  address: string;
  whatsapp: string;
  email: string;
  bank: string;
  footer: string;
};

const initialCustomers: Customer[] = [
  {
    id: 1,
    name: 'Budi Santoso',
    email: 'budi@example.com',
    phone: '0812 3456 7890',
    address: 'Jl. Merdeka 10',
    city: 'Bandung',
    note: 'Langganan premium',
  },
  {
    id: 2,
    name: 'Citra Wijaya',
    email: 'citra@example.com',
    phone: '0813 2222 4444',
    address: 'Jl. Sudirman 20',
    city: 'Jakarta',
    note: 'Sering bayar tepat waktu',
  },
];

const initialProducts: Product[] = [
  {
    id: 1,
    name: 'Website Company Profile',
    price: 2500000,
    unit: 'paket',
    description: 'Landing page dan halaman utama perusahaan',
  },
  {
    id: 2,
    name: 'Jasa Design Logo',
    price: 500000,
    unit: 'jasa',
    description: 'Desain logo modern dan editable',
  },
];

const initialInvoices: Invoice[] = [
  {
    id: 1,
    number: 'INV-001',
    date: '2026-07-01',
    dueDate: '2026-07-08',
    customer: 'Budi Santoso',
    status: 'Lunas',
    subtotal: 2500000,
    discount: 0,
    tax: 250000,
    total: 2750000,
  },
  {
    id: 2,
    number: 'INV-002',
    date: '2026-07-10',
    dueDate: '2026-07-20',
    customer: 'Citra Wijaya',
    status: 'Belum Dibayar',
    subtotal: 500000,
    discount: 50000,
    tax: 45000,
    total: 495000,
  },
];

const initialPayments: Payment[] = [
  {
    id: 1,
    invoice: 'INV-001',
    nominal: 2750000,
    date: '2026-07-02',
    method: 'Transfer Bank',
    note: 'Pembayaran penuh',
  },
];

const initialSettings: Settings = {
  companyName: 'InvoicePro Studio',
  address: 'Jl. Kembangan No. 12, Jakarta Barat',
  whatsapp: '+62 812 3456 7890',
  email: 'halo@invoicepro.id',
  bank: 'BCA 1234567890 a.n InvoicePro Studio',
  footer: 'Terima kasih atas kepercayaan Anda.',
};

const mapCustomer = (row: Record<string, unknown>): Customer => ({
  id: Number(row.id),
  name: String(row.name ?? ''),
  email: String(row.email ?? ''),
  phone: String(row.phone ?? ''),
  address: String(row.address ?? ''),
  city: String(row.city ?? ''),
  note: String(row.note ?? ''),
});

const mapProduct = (row: Record<string, unknown>): Product => ({
  id: Number(row.id),
  name: String(row.name ?? ''),
  price: Number(row.price ?? 0),
  unit: String(row.unit ?? ''),
  description: String(row.description ?? ''),
});

const mapInvoice = (row: Record<string, unknown>): Invoice => ({
  id: Number(row.id),
  number: String(row.number ?? ''),
  date: String(row.date ?? ''),
  dueDate: String(row.due_date ?? ''),
  customer: String(row.customer ?? ''),
  status: String(row.status ?? 'Belum Dibayar'),
  subtotal: Number(row.subtotal ?? 0),
  discount: Number(row.discount ?? 0),
  tax: Number(row.tax ?? 0),
  total: Number(row.total ?? 0),
});

const mapPayment = (row: Record<string, unknown>): Payment => ({
  id: Number(row.id),
  invoice: String(row.invoice ?? ''),
  nominal: Number(row.nominal ?? 0),
  date: String(row.date ?? ''),
  method: String(row.method ?? ''),
  note: String(row.note ?? ''),
  proofUrl: row.proof_url ? String(row.proof_url) : undefined,
});

const mapSettings = (row: Record<string, unknown>): Settings => ({
  companyName: String(row.company_name ?? ''),
  address: String(row.address ?? ''),
  whatsapp: String(row.whatsapp ?? ''),
  email: String(row.email ?? ''),
  bank: String(row.bank ?? ''),
  footer: String(row.footer ?? ''),
});

export default function InvoiceAdminApp() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeSection, setActiveSection] = useState<Section>('dashboard');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [passwordForm, setPasswordForm] = useState({ current: '', newPassword: '', confirm: '' });
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [settings, setSettings] = useState<Settings>(initialSettings);
  const [syncMessage, setSyncMessage] = useState('Mode demo aktif.');
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [selectedProof, setSelectedProof] = useState<File | null>(null);

  const [customerForm, setCustomerForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    note: '',
  });

  const [productForm, setProductForm] = useState({
    name: '',
    price: '',
    unit: '',
    description: '',
  });

  const [invoiceForm, setInvoiceForm] = useState({
    number: '',
    date: '',
    dueDate: '',
    customer: '',
    status: 'Belum Dibayar',
    subtotal: '',
    discount: '',
    tax: '',
    total: '',
  });

  const [paymentForm, setPaymentForm] = useState({
    invoice: '',
    nominal: '',
    date: '',
    method: 'Transfer Bank',
    note: '',
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const cookie = document.cookie
      .split(';')
      .map((item) => item.trim())
      .find((item) => item.startsWith('invoice-admin-auth='));
    setIsLoggedIn(Boolean(cookie));
  }, []);

  useEffect(() => {
    const client = supabase;

    if (!isSupabaseConfigured || !client) {
      setIsAuthReady(true);
      setSyncMessage('Mode demo aktif. Data disimpan di browser saja.');
      return;
    }

    let isMounted = true;

    const restoreSession = async () => {
      const {
        data: { session },
      } = await client.auth.getSession();
      if (!isMounted) return;
      setIsLoggedIn(Boolean(session));
      setIsAuthReady(true);
      setSyncMessage(session ? 'Sudah masuk dengan akun Supabase.' : 'Silakan masuk ke akun Supabase.');
    };

    restoreSession();

    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setIsLoggedIn(Boolean(session));
      setSyncMessage(session ? 'Sudah masuk dengan akun Supabase.' : 'Silakan masuk ke akun Supabase.');
    });

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const loadData = async () => {
      if (!isSupabaseConfigured || !supabase) {
        setSyncMessage('Mode demo aktif. Data disimpan di browser saja.');
        return;
      }

      try {
        const [customersRes, productsRes, invoicesRes, paymentsRes, settingsRes] = await Promise.all([
          supabase.from('customers').select('*').order('created_at', { ascending: false }),
          supabase.from('products').select('*').order('created_at', { ascending: false }),
          supabase.from('invoices').select('*').order('created_at', { ascending: false }),
          supabase.from('payments').select('*').order('created_at', { ascending: false }),
          supabase.from('settings').select('*').order('created_at', { ascending: false }),
        ]);

        if (customersRes.error) throw customersRes.error;
        if (productsRes.error) throw productsRes.error;
        if (invoicesRes.error) throw invoicesRes.error;
        if (paymentsRes.error) throw paymentsRes.error;
        if (settingsRes.error) throw settingsRes.error;

        const customerRows = (customersRes.data ?? []).map(mapCustomer);
        const productRows = (productsRes.data ?? []).map(mapProduct);
        const invoiceRows = (invoicesRes.data ?? []).map(mapInvoice);
        const paymentRows = (paymentsRes.data ?? []).map(mapPayment);
        const settingsRows = (settingsRes.data ?? []).map(mapSettings);

        setCustomers(customerRows.length ? customerRows : initialCustomers);
        setProducts(productRows.length ? productRows : initialProducts);
        setInvoices(invoiceRows.length ? invoiceRows : initialInvoices);
        setPayments(paymentRows.length ? paymentRows : initialPayments);
        setSettings(settingsRows[0] ? settingsRows[0] : initialSettings);

        if (!settingsRows[0]) {
          await supabase.from('settings').insert({
            company_name: initialSettings.companyName,
            address: initialSettings.address,
            whatsapp: initialSettings.whatsapp,
            email: initialSettings.email,
            bank: initialSettings.bank,
            footer: initialSettings.footer,
          });
        }

        setSyncMessage('Terhubung ke Supabase. Data tersimpan di database.');
      } catch (error) {
        console.error(error);
        setSyncMessage('Supabase belum terhubung. Data tetap berjalan di mode demo.');
      }
    };

    loadData();
  }, []);

  const stats = useMemo(() => {
    const paid = invoices.filter((invoice) => invoice.status === 'Lunas').length;
    const unpaid = invoices.filter((invoice) => invoice.status === 'Belum Dibayar').length;
    const revenue = invoices.reduce((sum, invoice) => sum + invoice.total, 0);

    return [
      { label: 'Total Invoice', value: invoices.length.toString(), tone: 'from-sky-500 to-cyan-400' },
      { label: 'Invoice Lunas', value: paid.toString(), tone: 'from-emerald-500 to-lime-400' },
      { label: 'Invoice Belum Bayar', value: unpaid.toString(), tone: 'from-amber-500 to-orange-400' },
      { label: 'Total Pendapatan', value: `Rp${revenue.toLocaleString('id-ID')}`, tone: 'from-violet-500 to-fuchsia-400' },
      { label: 'Customer Aktif', value: customers.length.toString(), tone: 'from-rose-500 to-pink-400' },
    ];
  }, [customers.length, invoices]);

  const monthlyData = [2500000, 1800000, 3200000, 2900000, 4100000, 3700000];

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();

    const client = supabase;
    if (isSupabaseConfigured && client) {
      const { data, error } = await client.auth.signInWithPassword({
        email: loginForm.email,
        password: loginForm.password,
      });

      if (error) {
        window.alert(error.message);
        setSyncMessage(error.message);
        return;
      }

      if (data.session) {
        document.cookie = 'invoice-admin-auth=1; path=/; max-age=86400';
        setIsLoggedIn(true);
        setActiveSection('dashboard');
        setSyncMessage('Login berhasil via Supabase.');
      }
      return;
    }

    if (loginForm.email === 'admin@invoice.com' && loginForm.password === 'admin123') {
      document.cookie = 'invoice-admin-auth=1; path=/; max-age=86400';
      setIsLoggedIn(true);
      setActiveSection('dashboard');
    } else {
      window.alert('Email atau password salah. Coba admin@invoice.com / admin123');
    }
  };

  const handleLogout = async () => {
    const client = supabase;
    if (isSupabaseConfigured && client) {
      await client.auth.signOut();
    }

    document.cookie = 'invoice-admin-auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    setIsLoggedIn(false);
    setSyncMessage('Anda telah keluar.');
  };

  const handlePasswordChange = async (event: React.FormEvent) => {
    event.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirm) {
      window.alert('Konfirmasi password tidak sama.');
      return;
    }

    const client = supabase;
    if (isSupabaseConfigured && client) {
      const { error } = await client.auth.updateUser({ password: passwordForm.newPassword });
      if (error) {
        window.alert(error.message);
        return;
      }
      setSyncMessage('Password akun Supabase berhasil diperbarui.');
    } else {
      setSyncMessage('Password demo berhasil diperbarui.');
    }

    setPasswordForm({ current: '', newPassword: '', confirm: '' });
  };

  const handleSettingsSave = async () => {
    const client = supabase;
    if (isSupabaseConfigured && client) {
      try {
        await client.from('settings').upsert({
          id: 1,
          company_name: settings.companyName,
          address: settings.address,
          whatsapp: settings.whatsapp,
          email: settings.email,
          bank: settings.bank,
          footer: settings.footer,
        });
        setSyncMessage('Pengaturan berhasil disimpan ke Supabase.');
      } catch (error) {
        console.error(error);
        setSyncMessage('Pengaturan gagal disimpan ke Supabase.');
      }
    }
  };

  const handleAddCustomer = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextCustomer: Customer = {
      id: Date.now(),
      ...customerForm,
    };

    setCustomers([nextCustomer, ...customers]);
    setCustomerForm({ name: '', email: '', phone: '', address: '', city: '', note: '' });

    const client = supabase;
    if (isSupabaseConfigured && client) {
      try {
        await client.from('customers').insert({
          name: nextCustomer.name,
          email: nextCustomer.email,
          phone: nextCustomer.phone,
          address: nextCustomer.address,
          city: nextCustomer.city,
          note: nextCustomer.note,
        });
        setSyncMessage('Customer berhasil disimpan ke Supabase.');
      } catch (error) {
        console.error(error);
        setSyncMessage('Customer disimpan di UI, namun gagal sinkron ke Supabase.');
      }
    }
  };

  const handleAddProduct = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextProduct: Product = {
      id: Date.now(),
      name: productForm.name,
      price: Number(productForm.price),
      unit: productForm.unit,
      description: productForm.description,
    };

    setProducts([nextProduct, ...products]);
    setProductForm({ name: '', price: '', unit: '', description: '' });

    const client = supabase;
    if (isSupabaseConfigured && client) {
      try {
        await client.from('products').insert({
          name: nextProduct.name,
          price: nextProduct.price,
          unit: nextProduct.unit,
          description: nextProduct.description,
        });
        setSyncMessage('Produk berhasil disimpan ke Supabase.');
      } catch (error) {
        console.error(error);
        setSyncMessage('Produk disimpan di UI, namun gagal sinkron ke Supabase.');
      }
    }
  };

  const handleAddInvoice = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextInvoice: Invoice = {
      id: Date.now(),
      number: invoiceForm.number || `INV-${String(invoices.length + 1).padStart(3, '0')}`,
      date: invoiceForm.date,
      dueDate: invoiceForm.dueDate,
      customer: invoiceForm.customer,
      status: invoiceForm.status,
      subtotal: Number(invoiceForm.subtotal),
      discount: Number(invoiceForm.discount),
      tax: Number(invoiceForm.tax),
      total: Number(invoiceForm.total),
    };

    setInvoices([nextInvoice, ...invoices]);
    setInvoiceForm({
      number: '',
      date: '',
      dueDate: '',
      customer: '',
      status: 'Belum Dibayar',
      subtotal: '',
      discount: '',
      tax: '',
      total: '',
    });

    const client = supabase;
    if (isSupabaseConfigured && client) {
      try {
        await client.from('invoices').insert({
          number: nextInvoice.number,
          date: nextInvoice.date,
          due_date: nextInvoice.dueDate,
          customer: nextInvoice.customer,
          status: nextInvoice.status,
          subtotal: nextInvoice.subtotal,
          discount: nextInvoice.discount,
          tax: nextInvoice.tax,
          total: nextInvoice.total,
        });
        setSyncMessage('Invoice berhasil disimpan ke Supabase.');
      } catch (error) {
        console.error(error);
        setSyncMessage('Invoice disimpan di UI, namun gagal sinkron ke Supabase.');
      }
    }
  };

  const handleAddPayment = async (event: React.FormEvent) => {
    event.preventDefault();
    let proofUrl = '';

    const client = supabase;
    if (selectedProof && isSupabaseConfigured && client) {
      const fileName = `proofs/${Date.now()}-${selectedProof.name.replace(/\s+/g, '-')}`;
      const { error } = await client.storage.from('proofs').upload(fileName, selectedProof, { upsert: true });

      if (error) {
        setSyncMessage(`Upload bukti gagal: ${error.message}`);
        window.alert(`Upload bukti gagal: ${error.message}`);
        return;
      }

      const { data } = client.storage.from('proofs').getPublicUrl(fileName);
      proofUrl = data.publicUrl;
    }

    const nextPayment: Payment = {
      id: Date.now(),
      invoice: paymentForm.invoice,
      nominal: Number(paymentForm.nominal),
      date: paymentForm.date,
      method: paymentForm.method,
      note: paymentForm.note,
      proofUrl: proofUrl || undefined,
    };

    setPayments([nextPayment, ...payments]);
    setPaymentForm({ invoice: '', nominal: '', date: '', method: 'Transfer Bank', note: '' });
    setSelectedProof(null);

    if (isSupabaseConfigured && client) {
      try {
        await client.from('payments').insert({
          invoice: nextPayment.invoice,
          nominal: nextPayment.nominal,
          date: nextPayment.date,
          method: nextPayment.method,
          note: nextPayment.note,
          proof_url: proofUrl || null,
        });
        setSyncMessage('Pembayaran berhasil disimpan ke Supabase.');
      } catch (error) {
        console.error(error);
        setSyncMessage('Pembayaran disimpan di UI, namun gagal sinkron ke Supabase.');
      }
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'customers', label: 'Customer', icon: '👤' },
    { id: 'products', label: 'Produk / Jasa', icon: '📦' },
    { id: 'invoices', label: 'Invoice', icon: '🧾' },
    { id: 'payments', label: 'Pembayaran', icon: '💳' },
    { id: 'reports', label: 'Laporan', icon: '📈' },
    { id: 'settings', label: 'Pengaturan', icon: '⚙️' },
  ] as const;

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_#0f172a,_#020617)] px-4 py-10 text-slate-100">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 lg:flex-row">
          <section className="flex-1 rounded-3xl border border-white/10 bg-white/10 p-8 shadow-2xl backdrop-blur-xl">
            <p className="mb-4 inline-flex rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1 text-sm font-medium text-cyan-300">
              Sistem Invoice Admin
            </p>
            <h1 className="text-4xl font-semibold leading-tight">Kelola invoice, pelanggan, dan pembayaran dari satu dashboard.</h1>
            <p className="mt-4 max-w-xl text-lg text-slate-300">
              Antarmuka ini membantu tim admin mengelola customer, produk, invoice, pembayaran, laporan, hingga pengaturan perusahaan dengan cepat.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {['Login aman', 'CRUD lengkap', 'Status invoice', 'Laporan & export'].map((item) => (
                <div key={item} className="rounded-2xl border border-white/10 bg-slate-900/50 px-4 py-3 text-sm text-slate-300">
                  {item}
                </div>
              ))}
            </div>
          </section>

          <section className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-950/70 p-8 shadow-2xl">
            <h2 className="text-2xl font-semibold">Masuk ke Panel Admin</h2>
            <p className="mt-2 text-sm text-slate-400">Gunakan akun demo berikut untuk mencoba fitur.</p>
            <p className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              Email: admin@invoice.com <br /> Password: admin123
            </p>
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <label className="block text-sm">
                <span className="mb-2 block text-slate-300">Email</span>
                <input
                  required
                  type="email"
                  value={loginForm.email}
                  onChange={(event) => setLoginForm({ ...loginForm, email: event.target.value })}
                  className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-slate-100 outline-none ring-0"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-2 block text-slate-300">Password</span>
                <input
                  required
                  type="password"
                  value={loginForm.password}
                  onChange={(event) => setLoginForm({ ...loginForm, password: event.target.value })}
                  className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-slate-100 outline-none ring-0"
                />
              </label>
              <button className="w-full rounded-2xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400">
                Masuk Sekarang
              </button>
            </form>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="w-full bg-slate-950 p-6 text-slate-100 lg:w-72 lg:shrink-0">
          <div className="rounded-3xl border border-white/10 bg-white/10 p-4">
            <p className="text-sm text-cyan-300">InvoicePro Admin</p>
            <h2 className="mt-2 text-xl font-semibold">Panel Invoice</h2>
            <p className="mt-2 text-sm text-slate-400">Kelola operasional perusahaan Anda.</p>
          </div>

          <nav className="mt-6 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition ${
                  activeSection === item.id ? 'bg-cyan-500 text-slate-950' : 'bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>{item.icon}</span> {item.label}
              </button>
            ))}
          </nav>

          <button
            onClick={handleLogout}
            className="mt-8 w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Logout
          </button>
        </aside>

        <main className="flex-1 p-6 lg:p-8">
          <header className="mb-6 flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.25em] text-cyan-600">{activeSection.replace(/(^\w|\s\w)/g, (c) => c.toUpperCase())}</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-900">Selamat datang, Admin Invoice</h1>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              Status sistem: <span className="font-semibold text-emerald-600">Online</span>
              <div className="mt-1 text-xs text-slate-500">{syncMessage}</div>
            </div>
          </header>

          {activeSection === 'dashboard' && (
            <div className="space-y-6">
              <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                {stats.map((stat) => (
                  <div key={stat.label} className={`rounded-3xl bg-gradient-to-br ${stat.tone} p-[1px]`}>
                    <div className="rounded-[calc(1.5rem-1px)] bg-white p-5">
                      <p className="text-sm text-slate-500">{stat.label}</p>
                      <p className="mt-2 text-2xl font-semibold text-slate-900">{stat.value}</p>
                    </div>
                  </div>
                ))}
              </section>

              <section className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">Grafik Pendapatan Bulanan</h2>
                      <p className="text-sm text-slate-500">Tren pendapatan 6 bulan terakhir</p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-600">+18%</span>
                  </div>
                  <div className="mt-8 flex h-56 items-end gap-3">
                    {monthlyData.map((value, index) => (
                      <div key={value} className="flex flex-1 flex-col items-center gap-2">
                        <div className="w-full rounded-t-2xl bg-gradient-to-t from-cyan-500 to-violet-500" style={{ height: `${(value / 5000000) * 100}%` }} />
                        <span className="text-xs text-slate-500">{['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'][index]}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-slate-950 p-6 text-slate-100 shadow-sm">
                  <h2 className="text-lg font-semibold">Ringkasan Operasional</h2>
                  <div className="mt-6 space-y-4 text-sm">
                    <div className="rounded-2xl bg-white/10 p-4">
                      <p className="text-slate-400">Invoice menunggu pembayaran</p>
                      <p className="mt-1 text-xl font-semibold">{invoices.filter((invoice) => invoice.status === 'Belum Dibayar').length} tagihan</p>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-4">
                      <p className="text-slate-400">Pembayaran terbaru</p>
                      <p className="mt-1 text-xl font-semibold">{payments.length} transaksi</p>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-4">
                      <p className="text-slate-400">Produk aktif</p>
                      <p className="mt-1 text-xl font-semibold">{products.length} item</p>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeSection === 'customers' && (
            <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Daftar Customer</h2>
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-left text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Nama</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">No HP</th>
                        <th className="px-4 py-3">Kota</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.map((customer) => (
                        <tr key={customer.id} className="border-t border-slate-200">
                          <td className="px-4 py-3 font-medium text-slate-800">{customer.name}</td>
                          <td className="px-4 py-3">{customer.email}</td>
                          <td className="px-4 py-3">{customer.phone}</td>
                          <td className="px-4 py-3">{customer.city}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Tambah Customer</h2>
                <form onSubmit={handleAddCustomer} className="mt-4 space-y-3">
                  {[
                    ['name', 'Nama'],
                    ['email', 'Email'],
                    ['phone', 'No HP'],
                    ['address', 'Alamat'],
                    ['city', 'Kota'],
                    ['note', 'Catatan'],
                  ].map(([field, label]) => (
                    <label key={field} className="block text-sm">
                      <span className="mb-1 block text-slate-600">{label}</span>
                      <input
                        required={field !== 'note'}
                        type={field === 'email' ? 'email' : 'text'}
                        value={customerForm[field as keyof typeof customerForm]}
                        onChange={(event) => setCustomerForm({ ...customerForm, [field]: event.target.value })}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                      />
                    </label>
                  ))}
                  <button className="w-full rounded-2xl bg-cyan-500 px-4 py-2.5 font-semibold text-white">Simpan Customer</button>
                </form>
              </section>
            </div>
          )}

          {activeSection === 'products' && (
            <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Daftar Produk / Jasa</h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {products.map((product) => (
                    <div key={product.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-slate-900">{product.name}</h3>
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-600">{product.unit}</span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{product.description}</p>
                      <p className="mt-3 text-lg font-semibold text-cyan-700">Rp{product.price.toLocaleString('id-ID')}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Tambah Produk / Jasa</h2>
                <form onSubmit={handleAddProduct} className="mt-4 space-y-3">
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Nama Produk</span>
                    <input
                      required
                      value={productForm.name}
                      onChange={(event) => setProductForm({ ...productForm, name: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Harga</span>
                    <input
                      required
                      type="number"
                      value={productForm.price}
                      onChange={(event) => setProductForm({ ...productForm, price: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Satuan</span>
                    <input
                      required
                      value={productForm.unit}
                      onChange={(event) => setProductForm({ ...productForm, unit: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Deskripsi</span>
                    <textarea
                      required
                      value={productForm.description}
                      onChange={(event) => setProductForm({ ...productForm, description: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                      rows={3}
                    />
                  </label>
                  <button className="w-full rounded-2xl bg-cyan-500 px-4 py-2.5 font-semibold text-white">Simpan Produk</button>
                </form>
              </section>
            </div>
          )}

          {activeSection === 'invoices' && (
            <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Daftar Invoice</h2>
                <div className="mt-4 space-y-3">
                  {invoices.map((invoice) => (
                    <div key={invoice.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">{invoice.number}</p>
                          <p className="text-sm text-slate-600">{invoice.customer}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-sm font-medium ${invoice.status === 'Lunas' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                          {invoice.status}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                        <span>Jatuh tempo: {invoice.dueDate}</span>
                        <span>Total: Rp{invoice.total.toLocaleString('id-ID')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Buat Invoice Baru</h2>
                <form onSubmit={handleAddInvoice} className="mt-4 space-y-3">
                  {[
                    ['number', 'Nomor Invoice'],
                    ['date', 'Tanggal'],
                    ['dueDate', 'Jatuh Tempo'],
                    ['customer', 'Customer'],
                    ['subtotal', 'Subtotal'],
                    ['discount', 'Diskon'],
                    ['tax', 'PPN'],
                    ['total', 'Total'],
                  ].map(([field, label]) => (
                    <label key={field} className="block text-sm">
                      <span className="mb-1 block text-slate-600">{label}</span>
                      <input
                        required={field !== 'number'}
                        type={field === 'subtotal' || field === 'discount' || field === 'tax' || field === 'total' ? 'number' : 'text'}
                        value={invoiceForm[field as keyof typeof invoiceForm]}
                        onChange={(event) => setInvoiceForm({ ...invoiceForm, [field]: event.target.value })}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                      />
                    </label>
                  ))}
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Status</span>
                    <select
                      value={invoiceForm.status}
                      onChange={(event) => setInvoiceForm({ ...invoiceForm, status: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    >
                      {['Draft', 'Belum Dibayar', 'Sebagian Dibayar', 'Lunas', 'Batal'].map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button className="w-full rounded-2xl bg-cyan-500 px-4 py-2.5 font-semibold text-white">Simpan Invoice</button>
                </form>
              </section>
            </div>
          )}

          {activeSection === 'payments' && (
            <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Riwayat Pembayaran</h2>
                <div className="mt-4 space-y-3">
                  {payments.map((payment) => (
                    <div key={payment.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-slate-900">{payment.invoice}</p>
                          <p className="text-sm text-slate-600">{payment.method}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-cyan-700">Rp{payment.nominal.toLocaleString('id-ID')}</p>
                          <p className="text-sm text-slate-600">{payment.date}</p>
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-slate-600">{payment.note}</p>
                      {payment.proofUrl ? (
                        <a href={payment.proofUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-sm font-medium text-cyan-700">
                          Lihat bukti transfer
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Catat Pembayaran</h2>
                <form onSubmit={handleAddPayment} className="mt-4 space-y-3">
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Invoice</span>
                    <input
                      required
                      value={paymentForm.invoice}
                      onChange={(event) => setPaymentForm({ ...paymentForm, invoice: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Nominal</span>
                    <input
                      required
                      type="number"
                      value={paymentForm.nominal}
                      onChange={(event) => setPaymentForm({ ...paymentForm, nominal: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Tanggal</span>
                    <input
                      required
                      type="date"
                      value={paymentForm.date}
                      onChange={(event) => setPaymentForm({ ...paymentForm, date: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Metode</span>
                    <select
                      value={paymentForm.method}
                      onChange={(event) => setPaymentForm({ ...paymentForm, method: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    >
                      {['Transfer Bank', 'QRIS', 'Tunai', 'Kartu'].map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Catatan</span>
                    <textarea
                      value={paymentForm.note}
                      onChange={(event) => setPaymentForm({ ...paymentForm, note: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                      rows={3}
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Bukti Transfer</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => setSelectedProof(event.target.files?.[0] ?? null)}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    />
                  </label>
                  <button className="w-full rounded-2xl bg-cyan-500 px-4 py-2.5 font-semibold text-white">Simpan Pembayaran</button>
                </form>
              </section>
            </div>
          )}

          {activeSection === 'reports' && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Laporan Keuangan</h2>
                  <p className="text-sm text-slate-500">Filter harian, mingguan, bulanan, tahunan dan ekspor PDF/Excel.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['Harian', 'Mingguan', 'Bulanan', 'Tahunan'].map((filter) => (
                    <button key={filter} className="rounded-full border border-slate-200 px-3 py-2 text-sm text-slate-600">
                      {filter}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {[
                  ['Total Pendapatan', `Rp${invoices.reduce((sum, item) => sum + item.total, 0).toLocaleString('id-ID')}`],
                  ['Invoice Lunas', invoices.filter((item) => item.status === 'Lunas').length],
                  ['Tagihan Tertunda', invoices.filter((item) => item.status === 'Belum Dibayar').length],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">{label}</p>
                    <p className="mt-2 text-xl font-semibold text-slate-900">{value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <button className="rounded-2xl bg-cyan-500 px-4 py-2.5 font-semibold text-white">Export PDF</button>
                <button className="rounded-2xl border border-slate-300 px-4 py-2.5 font-semibold text-slate-700">Export Excel</button>
              </div>
            </div>
          )}

          {activeSection === 'settings' && (
            <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Pengaturan Perusahaan</h2>
                <div className="mt-4 space-y-3">
                  {[
                    ['companyName', 'Nama Perusahaan'],
                    ['address', 'Alamat'],
                    ['whatsapp', 'Nomor WA'],
                    ['email', 'Email'],
                    ['bank', 'Rekening'],
                    ['footer', 'Footer Invoice'],
                  ].map(([field, label]) => (
                    <label key={field} className="block text-sm">
                      <span className="mb-1 block text-slate-600">{label}</span>
                      <input
                        value={settings[field as keyof Settings]}
                        onChange={(event) => setSettings({ ...settings, [field]: event.target.value })}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                      />
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={handleSettingsSave}
                    className="w-full rounded-2xl bg-cyan-500 px-4 py-2.5 font-semibold text-white"
                  >
                    Simpan Pengaturan
                  </button>
                </div>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Ganti Password</h2>
                <form onSubmit={handlePasswordChange} className="mt-4 space-y-3">
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Password Lama</span>
                    <input
                      required
                      type="password"
                      value={passwordForm.current}
                      onChange={(event) => setPasswordForm({ ...passwordForm, current: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Password Baru</span>
                    <input
                      required
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-slate-600">Konfirmasi Password</span>
                    <input
                      required
                      type="password"
                      value={passwordForm.confirm}
                      onChange={(event) => setPasswordForm({ ...passwordForm, confirm: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none"
                    />
                  </label>
                  <button className="w-full rounded-2xl bg-cyan-500 px-4 py-2.5 font-semibold text-white">Perbarui Password</button>
                </form>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
