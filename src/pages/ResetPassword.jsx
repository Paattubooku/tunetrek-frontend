import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { setPassword } from '../api/v1.js';

export default function ResetPassword() {
    const navigate = useNavigate();
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [status, setStatus] = useState('idle'); // idle, loading, success, error
    const [message, setMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (newPassword.length < 8) return setMessage("Password must be at least 8 characters.");
        if (newPassword !== confirmPassword) return setMessage("Passwords do not match.");

        setStatus('loading');
        setMessage('');

        try {
            // The e-mailed link lands here with #access_token=…&type=recovery.
            const hash = new URLSearchParams(window.location.hash.slice(1));
            const recoveryToken = hash.get('access_token');
            if (!recoveryToken) throw new Error('This reset link is invalid or has expired. Request a new one.');

            await setPassword(newPassword, recoveryToken);
            window.history.replaceState(null, '', window.location.pathname); // drop the token from the URL
            setStatus('success');
            setMessage('Password updated. Redirecting to login...');
            setTimeout(() => navigate('/login'), 3000); // Redirect after 3s
        } catch (error) {
            setStatus('error');
            setMessage(error.message || 'Reset failed. Please try again.');
        }
    };

    return (
        <div className="h-screen w-screen relative flex items-center justify-center p-4 overflow-hidden bg-slate-50 dark:bg-[#050505]">
            {/* Animated Background */}
            <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-100 to-white dark:from-[#0a0a0a] dark:to-black"></div>
                <div className="absolute -top-[20%] -left-[10%] w-[50vw] h-[50vw] bg-primary/20 rounded-full blur-[120px] mix-blend-multiply dark:mix-blend-screen opacity-50"></div>
            </div>

            <div className="relative z-10 w-full max-w-[380px]">
                <div className="backdrop-blur-2xl bg-white/70 dark:bg-[#121212]/60 border border-white/50 dark:border-white/10 shadow-2xl rounded-[2rem] p-8 flex flex-col gap-6 ring-1 ring-white/20">

                    <div className="text-center space-y-2">
                        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg shadow-purple-500/30 mb-2">
                            <span className="material-icons-round text-3xl text-white">key</span>
                        </div>
                        <h1 className="text-2xl font-black text-slate-900 dark:text-white">New Password</h1>
                        <p className="text-slate-500 dark:text-slate-400 text-sm">Please create a new password for your account.</p>
                    </div>

                    {message && (
                        <div className={`px-4 py-3 rounded-xl text-xs flex items-center gap-2 ${status === 'success' ? 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'}`}>
                            <span className="material-icons-round text-lg shrink-0">{status === 'success' ? 'check_circle' : 'error_outline'}</span>
                            <span className="font-medium">{message}</span>
                        </div>
                    )}

                    {status === 'success' ? (
                        <div className="text-center">
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-4">You will be redirected to the login page shortly.</p>
                            <Link to="/login" className="inline-block px-6 py-2 bg-primary text-white rounded-xl text-sm font-bold shadow-lg shadow-primary/30 hover:bg-primary-focus transition-all">Go to Login</Link>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider ml-2 opacity-80">New Password</label>
                                <div className="relative group">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors material-icons-round text-lg z-20">lock</span>
                                    <input
                                        type="password"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="relative z-10 w-full bg-white/50 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 pl-11 focus:outline-none focus:border-primary/50 dark:focus:border-primary/50 transition-all text-sm text-slate-900 dark:text-white placeholder:text-slate-400 font-medium"
                                        placeholder="Min 6 characters"
                                        minLength={6}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider ml-2 opacity-80">Confirm Password</label>
                                <div className="relative group">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors material-icons-round text-lg z-20">lock_open</span>
                                    <input
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="relative z-10 w-full bg-white/50 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 pl-11 focus:outline-none focus:border-primary/50 dark:focus:border-primary/50 transition-all text-sm text-slate-900 dark:text-white placeholder:text-slate-400 font-medium"
                                        placeholder="Repeat new password"
                                        minLength={6}
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={status === 'loading'}
                                className="group relative w-full bg-gradient-to-r from-primary to-purple-600 hover:to-purple-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-primary/25 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed overflow-hidden mt-2 text-sm"
                            >
                                {status === 'loading' ? (
                                    <div className="flex items-center justify-center gap-2">
                                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                        <span>Resetting...</span>
                                    </div>
                                ) : (
                                    <span>Reset Password</span>
                                )}
                            </button>
                        </form>
                    )}

                </div>
            </div>
        </div>
    );
}
