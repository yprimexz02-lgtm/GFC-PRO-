import React from 'react';
import { SignIn } from '@clerk/clerk-react';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { dark } from '@clerk/themes';

export const LoginScreen: React.FC = () => {
    return (
        <div className="h-full w-full bg-slate-950 text-white flex flex-col items-center justify-between p-4 relative overflow-y-auto overflow-x-hidden font-sans custom-scrollbar">

            {/* Background Effects */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] right-[-20%] w-[300px] h-[300px] bg-blue-600/20 rounded-full blur-[80px]" />
                <div className="absolute bottom-[-10%] left-[-10%] w-[250px] h-[250px] bg-purple-600/10 rounded-full blur-[60px]" />
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
            </div>

            <div className="flex-1 w-full flex flex-col items-center justify-center z-10 py-2 min-h-min">
                <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="w-full max-w-[320px] px-2 flex flex-col items-center" // Responsive width with padding
                >
                    {/* Logo Area */}
                    <div className="text-center mb-4">
                        <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-lg shadow-blue-500/20 mb-2">
                            <ShieldCheck size={28} className="text-white" />
                        </div>
                        <h1 className="text-xl font-bold text-white tracking-tight">GFC Pro Driver</h1>
                        <p className="text-xs text-slate-400 mt-1">
                            Acesse sua conta para continuar
                        </p>
                    </div>

                    {/* Clerk Login Component - FULL WIDTH RESPONSIVE */}
                    <div className="w-full">
                        <SignIn
                            appearance={{
                                baseTheme: dark,
                                layout: {
                                    socialButtonsPlacement: 'bottom',
                                    socialButtonsVariant: 'blockButton'
                                },
                                variables: {
                                    spacingUnit: '0.8rem',
                                    borderRadius: '0.5rem',
                                    fontSize: '0.875rem'
                                },
                                elements: {
                                    rootBox: "w-full box-border flex justify-center",
                                    card: "bg-transparent shadow-none border-none p-0 w-full max-w-full", // Ensure card doesn't overflow
                                    headerTitle: "hidden",
                                    headerSubtitle: "hidden",

                                    // Social Buttons - Force full width and centering
                                    socialButtonsBlockButton: "bg-white text-slate-900 hover:bg-slate-200 font-bold border-none h-10 w-full flex items-center justify-center gap-2",
                                    socialButtonsBlockButtonText: "font-semibold text-xs text-center",
                                    socialButtonsProviderIcon: "w-4 h-4 mr-1",
                                    socialButtons: "w-full flex justify-center",

                                    dividerLine: "bg-slate-800 my-3",
                                    dividerText: "text-slate-500 font-medium uppercase text-[10px]",

                                    // Primary Button
                                    formButtonPrimary: "bg-blue-600 hover:bg-blue-500 text-white font-bold h-10 w-full !shadow-lg shadow-blue-500/20 border-none text-xs uppercase tracking-wide",

                                    // Inputs
                                    formFieldInput: "bg-slate-900/50 border border-slate-800 focus:border-blue-500 text-white placeholder-slate-500 rounded-lg py-2.5 px-3 w-full text-sm",
                                    formFieldLabel: "text-slate-400 font-bold text-[10px] uppercase ml-1 mb-1 tracking-wider",

                                    footer: "mt-4", // Unhide footer
                                    footerActionText: "text-slate-400 text-xs font-medium",
                                    footerActionLink: "text-blue-400 hover:text-blue-300 font-bold ml-1"
                                }
                            }}
                        />
                    </div>
                </motion.div>
            </div>

            {/* Footer - Relative to flow */}
            <div className="text-[9px] text-slate-600 flex items-center gap-4 z-10 py-2">
                <button className="hover:text-slate-400">Termos</button>
                <button className="hover:text-slate-400">Privacidade</button>
                <button className="hover:text-slate-400">Ajuda</button>
            </div>
        </div>
    );
};