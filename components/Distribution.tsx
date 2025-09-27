
import React, { useState, useMemo } from 'react';
import type { MockData, Distribution, Species, Role, StockItem } from '../types';
import Card from './shared/Card';
import Spinner from './shared/Spinner';
import Table from './shared/Table';
import type { Column } from './shared/Table';
import Modal from './shared/Modal';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface StockExitsProps {
    data: MockData;
    setData: (data: MockData) => void;
    currentUserRole: Role;
}

const srsIdMap: { [key: string]: string } = {
    'SRS Azrou': 'srs-01',
    'SRS Sidi Amira': 'srs-02',
    'SRS Chefchaouen': 'srs-03',
    'SRS Marrakech': 'srs-04',
};

const StatCard: React.FC<{ icon: React.ReactNode; title: string; value: string | number; color: string }> = ({ icon, title, value, color }) => (
    <div className="bg-white rounded-xl shadow-md p-4">
        <div className="flex items-center">
            <div className={`p-3 rounded-full mr-4 ${color}`}>
                {icon}
            </div>
            <div>
                <p className="text-sm text-slate-500">{title}</p>
                <p className="text-2xl font-bold text-slate-800">{value}</p>
            </div>
        </div>
    </div>
);


const StockExitsPage: React.FC<StockExitsProps> = ({ data, setData, currentUserRole }) => {
    const { distributions: allDistributions, stockItems, species } = data;
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentItem, setCurrentItem] = useState<Partial<Distribution> | null>(null);

    const [summaryBy, setSummaryBy] = useState<'species' | 'destination'>('species');
    
    const { stockItemMap, speciesMap } = useMemo(() => {
        const stockItemMap = new Map(stockItems.map(s => [s.id, s]));
        const speciesMap = new Map(species.map(s => [s.id, s]));
        return { stockItemMap, speciesMap };
    }, [stockItems, species]);

    const visibleDistributions = useMemo(() => {
        if (currentUserRole === 'Central SSP') {
            return allDistributions;
        }
        const srsId = srsIdMap[currentUserRole!];
        if (!srsId) return [];
        const relevantStockItemIds = new Set(stockItems.filter(item => item.srsId === srsId).map(item => item.id));
        return allDistributions.filter(dist => relevantStockItemIds.has(dist.stockItemId));
    }, [allDistributions, stockItems, currentUserRole]);

    const filteredDistributions = useMemo(() => {
        return visibleDistributions.filter(dist => {
            const stockItem = stockItemMap.get(dist.stockItemId);
            const species = stockItem ? speciesMap.get(stockItem.speciesId) : null;
            const searchTermLower = searchTerm.toLowerCase();

            const matchesSearch = (
                dist.id.toLowerCase().includes(searchTermLower) ||
                (stockItem && stockItem.lotId.toLowerCase().includes(searchTermLower)) ||
                (species && species.commonName.toLowerCase().includes(searchTermLower)) ||
                dist.destination.toLowerCase().includes(searchTermLower)
            );

            const distDate = new Date(dist.distributionDate);
            const start = startDate ? new Date(startDate) : null;
            const end = endDate ? new Date(endDate) : null;
            if(start) start.setHours(0,0,0,0);
            if(end) end.setHours(23, 59, 59, 999);

            const matchesDate = (!start || distDate >= start) && (!end || distDate <= end);

            return matchesSearch && matchesDate;
        });
    }, [visibleDistributions, searchTerm, startDate, endDate, stockItemMap, speciesMap]);

    const { totalExitedKg, destinationCount, speciesCount } = useMemo(() => {
        const totalExitedKg = filteredDistributions.reduce((sum, dist) => sum + Number(dist.quantityKg || 0), 0);
        const destinationCount = new Set(filteredDistributions.map(d => d.destination)).size;
        const speciesIds = new Set(filteredDistributions.map(d => stockItemMap.get(d.stockItemId)?.speciesId).filter(Boolean));
        const speciesCount = speciesIds.size;
        return { totalExitedKg, destinationCount, speciesCount };
    }, [filteredDistributions, stockItemMap]);

    const summaryData = useMemo(() => {
        const groupedData: { [key: string]: number } = {};

        filteredDistributions.forEach(dist => {
            let key = '';
            if (summaryBy === 'species') {
                const stockItem = stockItemMap.get(dist.stockItemId);
                const species = stockItem ? speciesMap.get(stockItem.speciesId) : null;
                key = species ? species.commonName : 'Inconnue';
            } else { // destination
                key = dist.destination;
            }

            if (key) {
                groupedData[key] = (groupedData[key] || 0) + Number(dist.quantityKg || 0);
            }
        });

        return Object.entries(groupedData)
            .map(([name, quantity]) => ({ name, quantity: parseFloat(quantity.toFixed(2)) }))
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 7); // Top 7

    }, [filteredDistributions, summaryBy, stockItemMap, speciesMap]);


    const handleOpenModal = (item: Distribution | null = null) => {
        setCurrentItem(item ? { ...item } : {});
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setCurrentItem(null);
    };

    const handleSave = () => {
        if (!currentItem || !currentItem.stockItemId || !currentItem.quantityKg || !currentItem.destination) {
            alert("Veuillez remplir tous les champs obligatoires.");
            return;
        }

        // Ensure quantity is a number before saving.
        const finalItem = {
            ...currentItem,
            quantityKg: Number(currentItem.quantityKg || 0)
        }

        let newDistributions;

        if (finalItem.id) {
            newDistributions = allDistributions.map(d => d.id === finalItem.id ? finalItem as Distribution : d);
        } else {
            const newItem: Distribution = {
                ...finalItem,
                id: `DIST-${Date.now()}`,
                distributionDate: finalItem.distributionDate || new Date().toISOString().split('T')[0],
            } as Distribution;
            newDistributions = [newItem, ...allDistributions];
        }
        setData({ ...data, distributions: newDistributions });
        handleCloseModal();
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cette sortie ?')) {
            const newDistributions = allDistributions.filter(d => d.id !== id);
            setData({ ...data, distributions: newDistributions });
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const target = e.target as HTMLInputElement;
        const isNumber = target.type === 'number';

        setCurrentItem(prev => {
            if (!prev) return null;
            const parsedValue = isNumber ? (value === '' ? undefined : parseFloat(value)) : value;
            return { ...prev, [name]: parsedValue };
        });
    };

    const columns: Column<Distribution>[] = [
        { Header: 'ID Sortie', accessor: 'id' },
        { 
            Header: 'ID Lot (Stock)', 
            accessor: (row) => stockItemMap.get(row.stockItemId)?.lotId || 'N/A' 
        },
        { 
            Header: 'Espèce', 
            accessor: (row) => {
                const stockItem = stockItemMap.get(row.stockItemId);
                return stockItem ? (speciesMap.get(stockItem.speciesId)?.commonName || 'N/A') : 'N/A';
            }
        },
        { Header: 'Quantité (kg)', accessor: 'quantityKg' },
        { Header: 'Date de Sortie', accessor: 'distributionDate' },
        { Header: 'Destination', accessor: 'destination' },
        {
            Header: 'Actions',
            accessor: 'id',
            Cell: ({ row }) => (
                <div className="flex space-x-2">
                    <button onClick={() => handleOpenModal(row)} className="text-blue-600 hover:text-blue-900" title="Modifier">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                    </button>
                    <button onClick={() => handleDelete(row.id)} className="text-red-600 hover:text-red-900" title="Supprimer">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                    </button>
                </div>
            )
        }
    ];

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Sorties de Stock</h1>
            
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard 
                    icon={<StockExitIcon />} 
                    title="Quantité Totale Sortie (kg)" 
                    value={totalExitedKg.toFixed(2)}
                    color="bg-rose-100 text-rose-600"
                />
                <StatCard 
                    icon={<DestinationIcon />} 
                    title="Destinations Uniques" 
                    value={destinationCount}
                    color="bg-blue-100 text-blue-600"
                />
                <StatCard 
                    icon={<SpeciesIcon />} 
                    title="Espèces Distribuées" 
                    value={speciesCount}
                    color="bg-purple-100 text-purple-600"
                />
            </div>

            <Card>
                <div className="flex flex-wrap justify-between items-center mb-4 gap-4">
                    <h2 className="text-xl font-semibold text-slate-700">Statistiques des Sorties (Top 7)</h2>
                    <div className="flex space-x-2">
                        <button 
                            onClick={() => setSummaryBy('species')}
                            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${summaryBy === 'species' ? 'bg-rose-600 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-200'}`}
                        >
                            Par Espèce
                        </button>
                        <button 
                            onClick={() => setSummaryBy('destination')}
                            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${summaryBy === 'destination' ? 'bg-rose-600 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-200'}`}
                        >
                            Par Destination
                        </button>
                    </div>
                </div>
                <div className="w-full h-80">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={summaryData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" tick={{ fill: '#475569' }} />
                            <YAxis dataKey="name" type="category" width={150} tick={{ fill: '#475569', fontSize: 12 }} interval={0} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#ffffff',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '0.5rem',
                                }}
                                cursor={{ fill: 'rgba(241, 245, 249, 0.5)' }}
                            />
                            <Legend />
                            <Bar dataKey="quantity" name="Quantité (kg)" fill="#f43f5e" radius={[0, 4, 4, 0]} barSize={20}/>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            <Card>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4 items-end">
                     <div className="md:col-span-2">
                        <label htmlFor="search" className="sr-only">Rechercher</label>
                        <input
                            id="search"
                            type="text"
                            placeholder="Rechercher par Lot, Espèce, Destination..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                     </div>
                     <div className="grid grid-cols-2 gap-2">
                        <div>
                             <label htmlFor="startDate" className="block text-sm font-medium text-slate-700">De</label>
                             <input
                                id="startDate"
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full mt-1 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-500"
                            />
                        </div>
                        <div>
                            <label htmlFor="endDate" className="block text-sm font-medium text-slate-700">À</label>
                            <input
                                id="endDate"
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full mt-1 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-500"
                            />
                        </div>
                    </div>
                     <button 
                        onClick={() => handleOpenModal()}
                        className="px-4 py-2 bg-rose-600 text-white rounded-md hover:bg-rose-700 transition-colors shadow focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2">
                        Nouvelle Sortie
                    </button>
                </div>
                <Table columns={columns} data={filteredDistributions} />
            </Card>

            {isModalOpen && currentItem && (
                <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={currentItem.id ? 'Modifier la Sortie' : 'Nouvelle Sortie de Stock'}>
                     <div className="space-y-4">
                        <div>
                            <label htmlFor="stockItemId" className="block text-sm font-medium text-slate-700">Article en Stock (Lot - Espèce)</label>
                            <select name="stockItemId" value={currentItem.stockItemId || ''} onChange={handleInputChange} className="mt-1 block w-full pl-3 pr-10 py-2 border-slate-300 focus:outline-none focus:ring-rose-500 focus:border-rose-500 sm:text-sm rounded-md">
                                <option value="">Sélectionner un article</option>
                                {stockItems.map(item => <option key={item.id} value={item.id}>{item.lotId} - {speciesMap.get(item.speciesId)?.commonName}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="quantityKg" className="block text-sm font-medium text-slate-700">Quantité Sortie (kg)</label>
                            <input type="number" name="quantityKg" value={currentItem.quantityKg || ''} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm"/>
                        </div>
                        <div>
                            <label htmlFor="destination" className="block text-sm font-medium text-slate-700">Destination</label>
                            <input type="text" name="destination" value={currentItem.destination || ''} placeholder="Ex: CIRF, Titulaire MFP, Autre" onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm"/>
                        </div>
                        <div>
                            <label htmlFor="distributionDate" className="block text-sm font-medium text-slate-700">Date de Sortie</label>
                            <input type="date" name="distributionDate" value={currentItem.distributionDate || ''} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm"/>
                        </div>
                        <div className="flex justify-end space-x-3 pt-4">
                            <button onClick={handleCloseModal} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button>
                            <button onClick={handleSave} className="px-4 py-2 bg-rose-600 text-white rounded-md hover:bg-rose-700">Sauvegarder</button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
};

// --- ICONS ---
const StockExitIcon = () => (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"></path></svg>);
const DestinationIcon = () => (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>);
const SpeciesIcon = () => (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 7.172a4 4 0 00-5.656 0M9.172 16.828a4 4 0 005.656 0M9 12a2 2 0 104 0 2 2 0 00-4 0z"></path></svg>);


export default StockExitsPage;