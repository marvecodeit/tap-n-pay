import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
// Icon placeholders for lucide-react
function ArrowDownToLine(props: React.SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}><path d="M12 3v12m0 0l-4-4m4 4l4-4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M21 21H3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function Building2(props: React.SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}><rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2"/><path d="M9 21V9h6v12" strokeWidth="2"/></svg>;
}
function LayoutDashboard(props: React.SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}><rect x="3" y="3" width="7" height="9" rx="1" strokeWidth="2"/><rect x="14" y="3" width="7" height="5" rx="1" strokeWidth="2"/><rect x="14" y="12" width="7" height="9" rx="1" strokeWidth="2"/><rect x="3" y="16" width="7" height="5" rx="1" strokeWidth="2"/></svg>;
}
function LogOut(props: React.SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" strokeWidth="2"/><polyline points="16 17 21 12 16 7" strokeWidth="2"/><line x1="21" y1="12" x2="9" y2="12" strokeWidth="2"/></svg>;
}
function RefreshCw(props: React.SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}><polyline points="23 4 23 10 17 10" strokeWidth="2"/><polyline points="1 20 1 14 7 14" strokeWidth="2"/><path d="M3.51 9a9 9 0 0 1 14.13-3.36L23 10M1 14l5.36 5.36A9 9 0 0 0 20.49 15" strokeWidth="2"/></svg>;
}
function Search(props: React.SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}><circle cx="11" cy="11" r="8" strokeWidth="2"/><line x1="21" y1="21" x2="16.65" y2="16.65" strokeWidth="2"/></svg>;
}
function ShieldCheck(props: React.SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeWidth="2"/><path d="M9 12l2 2 4-4" strokeWidth="2"/></svg>;
}
function WalletCards(props: React.SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}><rect x="2" y="7" width="20" height="14" rx="2" strokeWidth="2"/><path d="M16 3h-8a2 2 0 0 0-2 2v2h12V5a2 2 0 0 0-2-2z" strokeWidth="2"/></svg>;
}
import { formatKobo } from '@tapnpay/ui';
import {
  getTapNPayErrorMessage,
  isTapNPayUnauthorizedError,
  TapNPayAxiosClient,
  type AdminLoginResponse,
  type AdminOverview,
  type AdminPaymentRecord,
  type AdminStudentRecord,
} from '@tapnpay/api-client';

const api = new TapNPayAxiosClient({
  baseUrl: import.meta.env.VITE_API_URL?.trim() || 'http://localhost:3000',
});
const TOKEN_KEY = 'tapnpay_admin_access_token';
type Page = 'Dashboard' | 'Students' | 'Transactions' | 'Account Funding';

function downloadCsv(filename: string, rows: string[][]) {
  const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const csv = rows.map((row) => row.map(escape).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function Login({ onLogin }: { onLogin: (session: AdminLoginResponse) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      onLogin(await api.loginAdmin({ email, password }));
    } catch (requestError) {
      setError(getTapNPayErrorMessage(requestError, 'Could not sign in.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#F8F3EC] p-4">
      <form className="w-full max-w-md space-y-5 rounded-2xl border border-[#EADCCB] bg-white p-7 shadow-sm" onSubmit={submit}>
        <div className="grid size-12 place-items-center rounded-xl bg-[#8A5A16] text-white"><ShieldCheck /></div>
        <header><h1 className="text-2xl font-bold text-[#34271A]">TapNPay admin</h1><p className="mt-1 text-sm text-[#75685A]">Sign in to view live campus payment data.</p></header>
        <label className="block text-sm font-medium text-[#51483F]">Admin email<input autoComplete="username" className="mt-1 block w-full rounded-lg border border-[#D8D2CC] px-3 py-2.5" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
        <label className="block text-sm font-medium text-[#51483F]">Password<input autoComplete="current-password" className="mt-1 block w-full rounded-lg border border-[#D8D2CC] px-3 py-2.5" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
        <button className="w-full rounded-lg bg-[#8A5A16] px-4 py-3 font-semibold text-white disabled:opacity-60" disabled={busy} type="submit">{busy ? 'Signing in...' : 'Sign in'}</button>
      </form>
    </main>
  );
}

export function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '');
  const [admin, setAdmin] = useState<AdminLoginResponse['admin'] | null>(null);
  const [page, setPage] = useState<Page>('Dashboard');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [students, setStudents] = useState<AdminStudentRecord[]>([]);
  const [transactions, setTransactions] = useState<AdminPaymentRecord[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [nextOverview, nextStudents, nextTransactions] = await Promise.all([
        api.getAdminOverview(),
        api.getAdminStudents(),
        api.getAdminTransactions(),
      ]);
      setOverview(nextOverview);
      setStudents(nextStudents);
      setTransactions(nextTransactions);
    } catch (requestError) {
      if (isTapNPayUnauthorizedError(requestError)) {
        sessionStorage.removeItem(TOKEN_KEY);
        api.clearToken();
        setToken('');
        setAdmin(null);
      } else {
        setError(getTapNPayErrorMessage(requestError, 'Could not load admin data.'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    api.setToken(token);
    void loadData();
  }, [loadData, token]);

  const filteredStudents = useMemo(() => {
    const term = query.trim().toLowerCase();
    return students.filter((student) =>
      `${student.name} ${student.matricId} ${student.email} ${student.department}`.toLowerCase().includes(term),
    );
  }, [query, students]);
  const filteredTransactions = useMemo(() => {
    const term = query.trim().toLowerCase();
    return transactions.filter((transaction) =>
      `${transaction.reference} ${transaction.studentName || ''} ${transaction.matricId || ''} ${transaction.status}`.toLowerCase().includes(term),
    );
  }, [query, transactions]);

  function acceptSession(session: AdminLoginResponse) {
    sessionStorage.setItem(TOKEN_KEY, session.accessToken);
    api.setToken(session.accessToken);
    setToken(session.accessToken);
    setAdmin(session.admin);
  }

  function signOut() {
    sessionStorage.removeItem(TOKEN_KEY);
    api.clearToken();
    setToken('');
    setAdmin(null);
    setOverview(null);
    setStudents([]);
    setTransactions([]);
  }

  if (!token) return <Login onLogin={acceptSession} />;

  const successfulAmount = Number(overview?.successfulAmountKobo ?? 0);
  return (
    <div className="min-h-screen bg-[#F8F3EC] text-[#34271A]">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EADCCB] bg-white px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#8A5A16] text-white"><Building2 className="size-5" /></span><div><b className="block">TapNPay</b><span className="text-xs text-[#75685A]">Admin · {admin?.email || 'Live records'}</span></div></div>
        <div className="flex items-center gap-2"><button className="inline-flex items-center gap-2 rounded-lg border border-[#EADCCB] px-3 py-2 text-sm font-semibold" disabled={loading} onClick={() => void loadData()} type="button"><RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} /> Refresh</button><button className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#75685A]" onClick={signOut} type="button"><LogOut className="size-4" /> Sign out</button></div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 p-4 sm:p-8 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Admin sections" className="flex gap-2 overflow-auto lg:flex-col">
          {(['Dashboard', 'Students', 'Transactions', 'Account Funding'] as const).map((item) => (
            <button className={`min-h-11 whitespace-nowrap rounded-lg px-4 text-left text-sm font-semibold ${page === item ? 'bg-[#8A5A16] text-white' : 'bg-white text-[#75685A]'}`} key={item} onClick={() => { setPage(item); setQuery(''); }} type="button">{item}</button>
          ))}
        </nav>
        <main className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[#8A5A16]">Live backend data</p><h1 className="mt-1 text-2xl font-bold">{page}</h1></div>{page !== 'Dashboard' && <label className="flex min-h-10 items-center gap-2 rounded-lg border border-[#EADCCB] bg-white px-3"><Search className="size-4 text-[#75685A]" /><input className="min-w-48 bg-transparent text-sm outline-none" onChange={(event) => setQuery(event.target.value)} placeholder="Search records" value={query} /></label>}</div>
          {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
          {loading && <p className="text-sm text-[#75685A]" role="status">Loading live records...</p>}
          {page === 'Dashboard' && <>
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ['Registered students', overview?.totalStudents ?? students.length],
                ['Payment attempts', overview?.totalPayments ?? transactions.length],
                ['Successful payments', overview?.successfulPayments ?? transactions.filter((item) => item.status === 'success').length],
                ['Verified funding', formatKobo(successfulAmount)],
              ].map(([label, value]) => <article className="rounded-xl border border-[#EADCCB] bg-white p-5" key={String(label)}><p className="text-sm text-[#75685A]">{label}</p><b className="mt-2 block text-2xl">{value}</b></article>)}
            </section>
            <section className="rounded-xl border border-[#EADCCB] bg-white p-5"><div className="mb-4 flex items-center gap-2"><LayoutDashboard className="size-5 text-[#8A5A16]" /><h2 className="font-bold">Recent payments</h2></div><PaymentTable rows={transactions.slice(0, 8)} /></section>
          </>}
          {page === 'Students' && <section className="overflow-auto rounded-xl border border-[#EADCCB] bg-white"><DataTable headers={['Student', 'Matric number', 'Email', 'Department', 'Level', 'Wallet', 'Verification']}><>{filteredStudents.map((student) => <tr className="border-t border-[#F0E6D9]" key={student.id}><td className="p-3 font-semibold">{student.name}</td><td className="p-3 font-mono text-xs">{student.matricId}</td><td className="p-3">{student.email}</td><td className="p-3">{student.department}</td><td className="p-3">{student.level}</td><td className="p-3">{student.walletBalance ? `₦${Number(student.walletBalance).toLocaleString('en-NG')}` : '₦0.00'}</td><td className="p-3">{student.isVerified ? 'Verified' : 'Pending'}</td></tr>)}</></DataTable>{!loading && filteredStudents.length === 0 && <Empty>There are no matching student records.</Empty>}<ExportButton onClick={() => downloadCsv('tapnpay-students.csv', [['Name', 'Matric number', 'Email', 'Department', 'Level', 'Verified'], ...filteredStudents.map((s) => [s.name, s.matricId, s.email, s.department, s.level, String(s.isVerified)])])} /></section>}
          {(page === 'Transactions' || page === 'Account Funding') && <section className="overflow-auto rounded-xl border border-[#EADCCB] bg-white"><div className="flex items-center gap-2 p-4"><WalletCards className="size-5 text-[#8A5A16]" /><h2 className="font-bold">{page === 'Transactions' ? 'Payment history' : 'Verified wallet funding'}</h2></div><PaymentTable rows={filteredTransactions.filter((item) => page !== 'Account Funding' || item.status === 'success')} /><ExportButton onClick={() => downloadCsv('tapnpay-payments.csv', [['Reference', 'Student', 'Matric number', 'Amount kobo', 'Currency', 'Status', 'Created'], ...filteredTransactions.map((t) => [t.reference, t.studentName || '', t.matricId || '', String(t.amountKobo), t.currency, t.status, t.createdAt])])} /></section>}
        </main>
      </div>
    </div>
  );
}

function DataTable({ headers, children }: { headers: string[]; children: ReactNode }) {
  return <table className="min-w-full text-left text-sm"><thead className="bg-[#FBF8F3] text-[#75685A]"><tr>{headers.map((header) => <th className="whitespace-nowrap px-3 py-3 font-semibold" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table>;
}

function PaymentTable({ rows }: { rows: AdminPaymentRecord[] }) {
  if (rows.length === 0) return <Empty>No payment records yet.</Empty>;
  return (
    <DataTable headers={['Reference', 'Student', 'Matric number', 'Amount', 'Status', 'Created']}>
      {rows.map((transaction) => (
        <tr className="border-t border-[#F0E6D9]" key={transaction.id}>
          <td className="p-3 font-mono text-xs">{transaction.reference}</td>
          <td className="p-3">{transaction.studentName || 'Student account'}</td>
          <td className="p-3">{transaction.matricId || '—'}</td>
          <td className="p-3 font-semibold">{formatKobo(transaction.amountKobo)}</td>
          <td className="p-3 capitalize">{transaction.status}</td>
          <td className="whitespace-nowrap p-3">{new Date(transaction.createdAt).toLocaleString()}</td>
        </tr>
      ))}
    </DataTable>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="p-8 text-center text-sm text-[#75685A]">{children}</p>;
}

function ExportButton({ onClick }: { onClick: () => void }) {
  return <div className="border-t border-[#F0E6D9] p-3"><button className="inline-flex items-center gap-2 rounded-lg border border-[#EADCCB] px-3 py-2 text-sm font-semibold" onClick={onClick} type="button"><ArrowDownToLine className="size-4" /> Export CSV</button></div>;
}

export default App;
