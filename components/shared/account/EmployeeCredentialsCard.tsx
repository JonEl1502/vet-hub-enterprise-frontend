import React, { useState } from 'react';
import { KeyRound, BadgeCheck, Eye, EyeOff } from 'lucide-react';
import { toast } from '../../../services';

/**
 * For the owner of a clinic or shop: set a team member's password and vouch for their email so they can sign in
 * right away, without waiting on an inbox. The server decides who may (owners only) and refuses the owner's own
 * row, so this only needs to show the controls.
 */
const EmployeeCredentialsCard: React.FC<{
  name: string;
  submit: (body: { password?: string; emailVerified?: boolean }) => Promise<any>;
}> = ({ name, submit }) => {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<'pw' | 'ver' | null>(null);

  const savePassword = async () => {
    if (password.length < 6) return toast.error('Use at least 6 characters');
    setBusy('pw');
    try { await submit({ password }); toast.success(`${name}'s password is set. They are signed out of other devices.`); setPassword(''); }
    catch (e: any) { toast.error(e?.message || 'Could not set the password'); }
    finally { setBusy(null); }
  };
  const verify = async () => {
    setBusy('ver');
    try { await submit({ emailVerified: true }); toast.success(`${name}'s email is marked verified`); }
    catch (e: any) { toast.error(e?.message || 'Could not verify the email'); }
    finally { setBusy(null); }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
      <div>
        <h2 className="text-sm font-black text-pine dark:text-zinc-100 uppercase tracking-tight flex items-center gap-2"><KeyRound size={15} /> Sign-in</h2>
        <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Set a password for {name} and vouch for their email, so they can sign in straight away.</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <input
            type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 6 characters)" autoComplete="new-password"
            className="w-full h-10 pl-3 pr-10 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm"
          />
          <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label={show ? 'Hide' : 'Show'}>
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        <button onClick={savePassword} disabled={busy !== null || !password} className="h-10 px-4 rounded-xl bg-pine text-white text-[11px] font-black uppercase tracking-wider disabled:opacity-50">
          {busy === 'pw' ? 'Saving…' : 'Set password'}
        </button>
      </div>
      <button onClick={verify} disabled={busy !== null} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-emerald-300 text-emerald-700 dark:text-emerald-400 text-[11px] font-black uppercase tracking-wider hover:bg-emerald-50 dark:hover:bg-emerald-500/10 disabled:opacity-50">
        <BadgeCheck size={15} /> {busy === 'ver' ? 'Verifying…' : 'Mark email as verified'}
      </button>
    </div>
  );
};

export default EmployeeCredentialsCard;
