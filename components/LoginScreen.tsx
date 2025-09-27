
import React, { useState } from 'react';
import type { Role } from '../types';

interface LoginScreenProps {
    onLogin: (role: Role) => void;
}

const roles: Exclude<Role, null>[] = [
    'Central SSP',
    'SRS Azrou',
    'SRS Chefchaouen',
    'SRS Sidi Amira',
    'SRS Marrakech'
];

const SeedIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-rose-500" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM3 9a7 7 0 1112.33 4.93l-1.41 1.41A5 5 0 109 5.07V3a8.001 8.001 0 00-6 6z" clipRule="evenodd" />
        <path d="M10.5 10a.5.5 0 01.5.5v3a.5.5 0 01-1 0v-3a.5.5 0 01.5-.5z" />
        <path d="M10 10a.5.5 0 00-1 0v3a.5.5 0 001 0v-3z" />
    </svg>
);


const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
    const [selectedRole, setSelectedRole] = useState<Role>(roles[0]);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedRole) {
            onLogin(selectedRole);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-100">
            <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-2xl shadow-lg">
                <div className="flex flex-col items-center">
                    <SeedIcon />
                    <h1 className="text-3xl font-bold text-slate-800 mt-4">Semences Pro</h1>
                    <p className="text-slate-500">Veuillez sélectionner votre profil pour continuer</p>
                </div>
                <form className="space-y-6" onSubmit={handleLogin}>
                    <div>
                        <label htmlFor="role-select" className="block text-sm font-medium text-slate-700 mb-2">
                            Profil d'utilisateur
                        </label>
                        <select
                            id="role-select"
                            value={selectedRole || ''}
                            onChange={(e) => setSelectedRole(e.target.value as Role)}
                            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                        >
                            {roles.map(role => (
                                <option key={role} value={role}>{role}</option>
                            ))}
                        </select>
                    </div>
                    <button
                        type="submit"
                        className="w-full py-3 px-4 bg-rose-600 text-white font-semibold rounded-lg hover:bg-rose-700 transition-colors shadow-md focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
                    >
                        Connexion
                    </button>
                </form>
                 <div className="mt-4 p-2 text-center text-slate-400 text-xs">
                    <p>&copy; 2024 Geo-Solutions</p>
                </div>
            </div>
        </div>
    );
};

export default LoginScreen;
