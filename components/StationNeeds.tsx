import React, { useState, useMemo, useEffect } from 'react';
import type { MockData, StationSeedNeed, Species, Srs, Role, NotificationType } from '../types';
import Card from './shared/Card';
import Table from './shared/Table';
import type { Column } from './shared/Table';
import Modal from './shared/Modal';

interface StationNeedsProps {
    data: MockData;
    setData: (data: MockData) => void;
    currentUserRole: Role;
    showNotification: (notification: NotificationType) => void;
}

const srsIdMap: { [key: string]: string } = {
    'SRS Azrou': 'srs-01',
    'SRS Sidi Amira': 'srs-02',
    'SRS Chefchaouen': 'srs-03',
    'SRS Marrakech': 'srs-04',
};

type SpeciesDetails = {
    currentStock: number;
    lotsInfo: { lotId: string; latestGermination: number | null }[];
    avgGermination: number | null;
    viability: 'Élevée' | 'Moyenne' | 'Faible' | 'N/A';
    averageAnnualExits: number;
    conservationDuration: number | null;
    suggestedQuantity: number;
};

const StationNeeds: React.FC<StationNeedsProps> = ({ data, setData, currentUserRole, showNotification }) => {
    const { stationSeedNeeds: allNeeds, species, srs, stockItems, distributions, qualityChecks } = data;
    
    const [filterSrs, setFilterSrs] = useState('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentItem, setCurrentItem] = useState<Partial<StationSeedNeed> | null>(null);
    const [selectedGenus, setSelectedGenus] = useState('');
    const [selectedSpeciesDetails, setSelectedSpeciesDetails] = useState<SpeciesDetails | null>(null);

    const { speciesMap, srsMap, genera, speciesByGenus } = useMemo(() => {
        const speciesMap = new Map(species.map(s => [s.id, s]));
        const srsMap = new Map(srs.map(s => [s.id, s]));
        const genera = [...new Set(species.map(s => s.genus))].sort();
        const speciesByGenus = new Map<string, Species[]>();
        species.forEach(s => {
            const list = speciesByGenus.get(s.genus) || [];
            list.push(s);
            speciesByGenus.set(s.genus, list);
        });
        return { speciesMap, srsMap, genera, speciesByGenus };
    }, [species, srs]);

    const visibleNeeds = useMemo(() => {
        if (currentUserRole === 'Central SSP') {
            if (filterSrs === 'all') return allNeeds;
            return allNeeds.filter(need => need.srsId === filterSrs);
        }
        const srsId = srsIdMap[currentUserRole!];
        return allNeeds.filter(need => need.srsId === srsId);
    }, [allNeeds, currentUserRole, filterSrs]);

    const handleOpenModal = (item: StationSeedNeed | null = null) => {
        if (item) {
            const species = speciesMap.get(item.speciesId);
            setSelectedGenus(species?.genus || '');
            setCurrentItem({ ...item });
        } else {
            setSelectedGenus('');
            setCurrentItem({});
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setCurrentItem(null);
        setSelectedGenus('');
        setSelectedSpeciesDetails(null);
    };

    const handleSave = () => {
        if (!currentItem || !currentItem.speciesId) {
            showNotification({ message: "Veuillez sélectionner une espèce.", type: 'error' });
            return;
        }

        let newNeeds;
        if (currentItem.id) {
            newNeeds = allNeeds.map(n => n.id === currentItem.id ? currentItem as StationSeedNeed : n);
        } else {
            const srsId = srsIdMap[currentUserRole!];
            const newNeed: StationSeedNeed = {
                id: `ssn-${Date.now()}`,
                submissionDate: new Date().toISOString().split('T')[0],
                srsId: srsId,
                ...currentItem,
            } as StationSeedNeed;
            newNeeds = [newNeed, ...allNeeds];
        }
        setData({ ...data, stationSeedNeeds: newNeeds });
        showNotification({ message: "Besoin enregistré avec succès.", type: 'success' });
        handleCloseModal();
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer ce besoin ?')) {
            const newNeeds = allNeeds.filter(n => n.id !== id);
            setData({ ...data, stationSeedNeeds: newNeeds });
            showNotification({ message: "Besoin supprimé.", type: 'info' });
        }
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const target = e.target as HTMLInputElement;
        const isNumber = target.type === 'number';
        
        if (name === 'speciesId') {
            updateSpeciesDetails(value);
        }

        setCurrentItem(prev => prev ? { ...prev, [name]: isNumber && value !== '' ? parseFloat(value) : value } : null);
    };

    const handleGenusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedGenus(e.target.value);
        setCurrentItem(prev => prev ? { ...prev, speciesId: '' } : null);
        setSelectedSpeciesDetails(null);
    };

    const updateSpeciesDetails = (speciesId: string) => {
        if (!speciesId || !currentUserRole || currentUserRole === 'Central SSP') {
            setSelectedSpeciesDetails(null);
            return;
        }
        const srsId = srsIdMap[currentUserRole];
        if (!srsId) return;

        const currentStock = stockItems
            .filter(item => item.srsId === srsId && item.speciesId === speciesId)
            .reduce((sum, item) => sum + item.quantityKg, 0);

        const lotsForSpeciesInSrs = stockItems
            .filter(item => item.srsId === srsId && item.speciesId === speciesId)
            .map(item => item.lotId);
        
        const lotsInfo = [...new Set(lotsForSpeciesInSrs)].map(lotId => {
            const latestCheck = qualityChecks
                .filter(qc => qc.lotId === lotId)
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
            return { lotId, latestGermination: latestCheck?.germinationRate || null };
        });

        const validGerminations = lotsInfo.map(l => l.latestGermination).filter(g => g !== null) as number[];
        const avgGermination = validGerminations.length > 0 ? validGerminations.reduce((sum, g) => sum + g, 0) / validGerminations.length : null;

        let viability: 'Élevée' | 'Moyenne' | 'Faible' | 'N/A' = 'N/A';
        if (avgGermination) {
            if (avgGermination > 85) viability = 'Élevée';
            else if (avgGermination >= 70) viability = 'Moyenne';
            else viability = 'Faible';
        }

        const threeYearsAgo = new Date();
        threeYearsAgo.setFullYear(threeYearsAgo.getFullYear() - 3);
        const past3YearExitsTotal = distributions
            .filter(dist => new Date(dist.distributionDate) >= threeYearsAgo)
            .filter(dist => {
                const stockItem = stockItems.find(si => si.id === dist.stockItemId);
                return stockItem && stockItem.srsId === srsId && stockItem.speciesId === speciesId;
            })
            .reduce((sum, dist) => sum + dist.quantityKg, 0);
        
        const averageAnnualExits = past3YearExitsTotal / 3;

        const conservationDuration = speciesMap.get(speciesId)?.conservationDurationYears || null;
        const suggestedQuantity = Math.max(0, averageAnnualExits - currentStock);

        const details = { currentStock, lotsInfo, avgGermination, viability, averageAnnualExits, conservationDuration, suggestedQuantity };
        setSelectedSpeciesDetails(details);
        setCurrentItem(prev => ({
            ...prev,
            outgoingQuantity3YearsKg: parseFloat(details.averageAnnualExits.toFixed(2)),
            oldStockGerminationRate: details.avgGermination ? parseFloat(details.avgGermination.toFixed(2)) : 0,
            requestedQuantityKg: parseFloat(details.suggestedQuantity.toFixed(2)),
        }));
    };

    const baseColumns: Column<StationSeedNeed>[] = [
        { Header: 'Espèce', accessor: (row) => speciesMap.get(row.speciesId)?.commonName || 'N/A' },
        { Header: 'Qté Demandée (kg)', accessor: 'requestedQuantityKg' },
        { Header: 'Durée Conserv. Espèce (ans)', accessor: (row) => speciesMap.get(row.speciesId)?.conservationDurationYears || 'N/A' },
        { Header: 'Moy. Sorties (kg/an)', accessor: (row) => row.outgoingQuantity3YearsKg.toFixed(2) },
        { Header: 'Taux Germ. Stock (%)', accessor: 'oldStockGerminationRate' },
        { Header: 'Date Soumission', accessor: 'submissionDate' },
    ];

    const centralColumns: Column<StationSeedNeed>[] = [
        { Header: 'Station SRS', accessor: (row) => srsMap.get(row.srsId)?.name || 'N/A' },
        ...baseColumns
    ];

    const srsColumns: Column<StationSeedNeed>[] = [
        ...baseColumns,
        {
            Header: 'Actions',
            accessor: 'id',
            Cell: ({ row }) => (
                <div className="flex space-x-2">
                    <button onClick={() => handleOpenModal(row)} className="text-blue-600 hover:text-blue-900" title="Modifier"><PencilIcon /></button>
                    <button onClick={() => handleDelete(row.id)} className="text-red-600 hover:text-red-900" title="Supprimer"><TrashIcon /></button>
                </div>
            )
        }
    ];

    const isCentral = currentUserRole === 'Central SSP';

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">
                {isCentral ? "Consulter les Besoins des Stations" : "Mes Besoins en Semences"}
            </h1>
            <Card>
                <div className="flex justify-between items-center mb-4">
                    {isCentral ? (
                        <div>
                            <label htmlFor="srsFilter" className="block text-sm font-medium text-slate-700">Filtrer par Station</label>
                            <select id="srsFilter" value={filterSrs} onChange={e => setFilterSrs(e.target.value)} className="mt-1 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-500">
                                <option value="all">Toutes les stations</option>
                                {srs.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                    ) : <div></div>}
                    {!isCentral && (
                         <button 
                            onClick={() => handleOpenModal()}
                            className="px-4 py-2 bg-rose-600 text-white rounded-md hover:bg-rose-700 transition-colors shadow focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2">
                            Ajouter un Besoin
                        </button>
                    )}
                </div>
                <Table columns={isCentral ? centralColumns : srsColumns} data={visibleNeeds} />
            </Card>

            {!isCentral && isModalOpen && currentItem && (
                 <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={currentItem.id ? 'Modifier le Besoin' : 'Nouveau Besoin'}>
                     <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <div>
                                <label className="block text-sm font-medium text-slate-700">Genre</label>
                                <select value={selectedGenus} onChange={handleGenusChange} className="mt-1 block w-full input-field">
                                    <option value="">Sélectionner un genre</option>
                                    {genera.map(g => <option key={g} value={g}>{g}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="speciesId" className="block text-sm font-medium text-slate-700">Espèce</label>
                                <select name="speciesId" value={currentItem.speciesId || ''} onChange={handleInputChange} disabled={!selectedGenus} className="mt-1 block w-full input-field disabled:bg-slate-50">
                                    <option value="">Sélectionner une espèce</option>
                                    {selectedGenus && speciesByGenus.get(selectedGenus)?.map(s => <option key={s.id} value={s.id}>{s.commonName}</option>)}
                                </select>
                            </div>
                        </div>

                        {selectedSpeciesDetails && (
                            <Card className="bg-slate-50">
                                <h3 className="text-md font-semibold text-slate-700 mb-3">Analyse du Stock Actuel</h3>
                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm mb-3">
                                    <div><span className="font-semibold">Stock Actuel:</span> {selectedSpeciesDetails.currentStock.toFixed(2)} kg</div>
                                    <div><span className="font-semibold">Viabilité:</span> <span className={`font-bold ${selectedSpeciesDetails.viability === 'Élevée' ? 'text-green-600' : selectedSpeciesDetails.viability === 'Moyenne' ? 'text-amber-600' : 'text-red-600'}`}>{selectedSpeciesDetails.viability}</span></div>
                                </div>
                                {selectedSpeciesDetails.lotsInfo.length > 0 && (
                                    <div className="text-sm">
                                        <p className="font-semibold mb-1">Lots en stock pour cette espèce :</p>
                                        <ul className="list-disc list-inside text-slate-600">
                                            {selectedSpeciesDetails.lotsInfo.map(l => (
                                                <li key={l.lotId}>{l.lotId} (Dernier TG: {l.latestGermination ? `${l.latestGermination}%` : 'N/A'})</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </Card>
                        )}
                        
                         <div>
                            <label htmlFor="requestedQuantityKg" className="block text-sm font-medium text-slate-700">Besoin en Semences (kg)</label>
                            <input type="number" name="requestedQuantityKg" value={currentItem.requestedQuantityKg || ''} onChange={handleInputChange} className="mt-1 block w-full input-field"/>
                            {selectedSpeciesDetails && (
                                <p className="text-sm text-rose-600 mt-1">Suggestion de quantité (basée sur la moyenne des sorties et le stock): {selectedSpeciesDetails.suggestedQuantity.toFixed(2)} kg</p>
                            )}
                        </div>
                        <fieldset className="p-4 border rounded-md">
                            <legend className="px-2 font-semibold text-slate-700">Données de Calcul</legend>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700">Durée Conserv. (ans)</label>
                                    <input type="text" readOnly value={selectedSpeciesDetails?.conservationDuration || 'N/A'} className="mt-1 block w-full input-field bg-slate-100 cursor-not-allowed"/>
                                </div>
                                <div>
                                    <label htmlFor="outgoingQuantity3YearsKg" className="block text-sm font-medium text-slate-700">Moyenne sorties annuelles (3 ans)</label>
                                    <input type="number" name="outgoingQuantity3YearsKg" value={currentItem.outgoingQuantity3YearsKg?.toFixed(2) || ''} onChange={handleInputChange} className="mt-1 block w-full input-field"/>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700">Taux Germ. moyen (%)</label>
                                    <input type="text" readOnly value={currentItem.oldStockGerminationRate?.toFixed(2) || ''} className="mt-1 block w-full input-field bg-slate-100 cursor-not-allowed"/>
                                </div>
                            </div>
                        </fieldset>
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
const PencilIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>);
const TrashIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>);

export default StationNeeds;