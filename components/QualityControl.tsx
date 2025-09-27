import React, { useState, useMemo } from 'react';
import type { MockData, QualityCheck, Lot, Species, Role, Provenance, Region, SeedStand } from '../types';
import Card from './shared/Card';
import Table from './shared/Table';
import type { Column } from './shared/Table';
import Modal from './shared/Modal';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface QualityControlProps {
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

const QualityControl: React.FC<QualityControlProps> = ({ data, setData, currentUserRole }) => {
    const { qualityChecks: allQualityChecks, lots, species, provenances, seedStands, regions } = data;
    
    const [filterLotId, setFilterLotId] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentCheck, setCurrentCheck] = useState<Partial<QualityCheck> | null>(null);

    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [historyLotData, setHistoryLotData] = useState<{lotId: string; checks: QualityCheck[] } | null>(null);
    
    const { speciesMap, lotMap, provenanceMap, seedStandMap, regionMap } = useMemo(() => {
        const speciesMap = new Map(species.map(s => [s.id, s]));
        const lotMap = new Map(lots.map(l => [l.id, l]));
        const provenanceMap = new Map(provenances.map(p => [p.id, p]));
        const seedStandMap = new Map(seedStands.map(ss => [ss.id, ss]));
        const regionMap = new Map(regions.map(r => [r.id, r]));
        return { speciesMap, lotMap, provenanceMap, seedStandMap, regionMap };
    }, [species, lots, provenances, seedStands, regions]);

    const lotsBySpecies = useMemo(() => {
        const sortedLots = [...lots].sort((a, b) => a.id.localeCompare(b.id));
        const grouped = new Map<string, Lot[]>();
        sortedLots.forEach(lot => {
            const species = speciesMap.get(lot.speciesId);
            const groupName = species ? species.commonName : 'Espèce Inconnue';
            if (!grouped.has(groupName)) {
                grouped.set(groupName, []);
            }
            grouped.get(groupName)!.push(lot);
        });
        return new Map([...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0])));
    }, [lots, speciesMap]);

    const visibleChecks = useMemo(() => {
        if (currentUserRole === 'Central SSP') {
            return allQualityChecks;
        }
        const srsId = srsIdMap[currentUserRole!];
        if (!srsId) return [];
        const relevantLotIds = new Set(lots.filter(lot => lot.srsId === srsId).map(lot => lot.id));
        return allQualityChecks.filter(check => relevantLotIds.has(check.lotId));
    }, [allQualityChecks, lots, currentUserRole]);

    const filteredChecks = useMemo(() => {
        return visibleChecks.filter(check => {
            const matchesLot = !filterLotId || check.lotId === filterLotId;
            
            const checkDate = new Date(check.date);
            const start = startDate ? new Date(startDate) : null;
            const end = endDate ? new Date(endDate) : null;
            if(start) start.setHours(0,0,0,0);
            if(end) end.setHours(23, 59, 59, 999);

            const matchesDate = (!start || checkDate >= start) && (!end || checkDate <= end);

            return matchesLot && matchesDate;
        }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [visibleChecks, filterLotId, startDate, endDate]);

    const handleOpenModal = (check: QualityCheck | null = null) => {
        setCurrentCheck(check ? { ...check } : { });
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setCurrentCheck(null);
    };
    
    const handleViewHistory = (lotId: string) => {
        const checksForLot = allQualityChecks
            .filter(qc => qc.lotId === lotId)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        setHistoryLotData({
            lotId: lotId,
            checks: checksForLot
        });
        setIsHistoryModalOpen(true);
    };

    const handleSave = () => {
        if (!currentCheck || !currentCheck.lotId || !currentCheck.date) {
            alert("Veuillez renseigner le lot et la date du contrôle.");
            return;
        }

        const hasValue = currentCheck.germinationRate != null || currentCheck.purity != null || currentCheck.moistureContent != null || currentCheck.thousandSeedWeight != null;
        if (!hasValue) {
            alert("Veuillez saisir au moins un résultat de test.");
            return;
        }

        let newChecks: QualityCheck[];
        if (currentCheck.id) {
            newChecks = allQualityChecks.map(qc => qc.id === currentCheck.id ? currentCheck as QualityCheck : qc);
        } else {
            const newCheck: QualityCheck = {
                ...currentCheck,
                id: `QC-${Date.now()}`,
            } as QualityCheck;
            newChecks = [newCheck, ...allQualityChecks];
        }
        
        setData({ ...data, qualityChecks: newChecks });
        handleCloseModal();
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cette entrée de contrôle ?')) {
            const newChecks = allQualityChecks.filter(qc => qc.id !== id)
            setData({ ...data, qualityChecks: newChecks });
        }
    };

    const getLotTooltipText = (lotId: string): string => {
        const lot = lotMap.get(lotId);
        if (!lot) return lotId;

        const speciesName = speciesMap.get(lot.speciesId)?.commonName || 'Inconnue';
        let sourceText = '';
        if (lot.provenanceId) {
            const provenance = provenanceMap.get(lot.provenanceId);
            sourceText = `Provenance: ${provenance?.name || 'Inconnue'}`;
        } else if (lot.seedStandId) {
            const seedStand = seedStandMap.get(lot.seedStandId);
            const region = seedStand ? regionMap.get(seedStand.regionId) : null;
            sourceText = `Peuplement: ${seedStand?.name || 'Inconnu'} (${region?.name || 'Région Inconnue'})`;
        }
        
        return `Lot: ${lot.id}\nAnnée: ${lot.harvestYear}\nEspèce: ${speciesName}\n${sourceText}`;
    };

    const columns: Column<QualityCheck>[] = [
        { 
            Header: 'ID Lot', 
            accessor: 'lotId',
            Cell: ({ value }) => <span title={getLotTooltipText(value)} className="font-semibold text-slate-800">{value}</span>
        },
        { Header: 'Espèce', accessor: (row) => {
            const lot = lotMap.get(row.lotId);
            return lot ? speciesMap.get(lot.speciesId)?.commonName : 'N/A';
        }},
        { Header: 'Date', accessor: 'date' },
        { Header: 'Taux Germ. (%)', accessor: 'germinationRate', Cell: ({ value }) => value ?? 'N/A' },
        { Header: 'Pureté (%)', accessor: 'purity', Cell: ({ value }) => value ?? 'N/A' },
        { Header: 'Teneur Eau (%)', accessor: 'moistureContent', Cell: ({ value }) => value ?? 'N/A' },
        { Header: 'Poids/1000 Grains (g)', accessor: 'thousandSeedWeight', Cell: ({ value }) => value ?? 'N/A' },
        {
            Header: 'Actions',
            accessor: 'id',
            Cell: ({ row }) => (
                <div className="flex space-x-2">
                    <button onClick={() => handleViewHistory(row.lotId)} className="text-gray-500 hover:text-gray-800" title="Historique du lot">
                        <HistoryIcon />
                    </button>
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

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const isNumber = (e.target as HTMLInputElement).type === 'number';
        setCurrentCheck(prev => {
            if (!prev) return null;
            const parsedValue = isNumber ? (value === '' ? undefined : parseFloat(value)) : value;
            return { ...prev, [name]: parsedValue };
        });
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Contrôle Qualité</h1>
            <Card>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4 items-end">
                    <div>
                        <label htmlFor="lotFilter" className="block text-sm font-medium text-slate-700">Filtrer par Lot</label>
                        <select id="lotFilter" value={filterLotId} onChange={e => setFilterLotId(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-500">
                           <option value="">Tous les lots</option>
                           {[...new Set(visibleChecks.map(qc => qc.lotId))].sort().map(lotId => <option key={lotId} value={lotId}>{lotId}</option>)}
                        </select>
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
                        Nouveau Contrôle
                    </button>
                </div>
                <Table columns={columns} data={filteredChecks} />
            </Card>

            {isModalOpen && currentCheck && (
                <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={currentCheck.id ? 'Modifier le Contrôle' : 'Nouveau Contrôle'}>
                    {(() => {
                        const selectedLot = currentCheck.lotId ? lotMap.get(currentCheck.lotId) : null;
                        const selectedSpeciesName = selectedLot ? speciesMap.get(selectedLot.speciesId)?.commonName : null;

                        return (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="lotId" className="block text-sm font-medium text-slate-700">Lot*</label>
                                        <div className="flex items-center space-x-2">
                                            <select name="lotId" value={currentCheck.lotId ?? ''} onChange={handleInputChange} className="mt-1 block w-full input-field">
                                                <option value="">Sélectionner un lot</option>
                                                {Array.from(lotsBySpecies.entries()).map(([speciesName, speciesLots]) => (
                                                    <optgroup key={speciesName} label={speciesName}>
                                                        {speciesLots.map(l => (
                                                            <option key={l.id} value={l.id}>{l.id}</option>
                                                        ))}
                                                    </optgroup>
                                                ))}
                                            </select>
                                            {selectedSpeciesName && (
                                                <span className="mt-1 px-3 py-2 bg-slate-100 text-slate-600 text-sm rounded-md whitespace-nowrap truncate" title={selectedSpeciesName}>
                                                    {selectedSpeciesName}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <label htmlFor="date" className="block text-sm font-medium text-slate-700">Date du contrôle*</label>
                                        <input type="date" name="date" value={currentCheck.date ?? ''} onChange={handleInputChange} className="mt-1 block w-full input-field"/>
                                    </div>
                                </div>
                                <p className="text-sm text-slate-500 italic">Veuillez saisir au moins une des valeurs de test ci-dessous.</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="germinationRate" className="block text-sm font-medium text-slate-700">Taux Germination (%)</label>
                                        <input type="number" name="germinationRate" value={currentCheck.germinationRate ?? ''} onChange={handleInputChange} className="mt-1 block w-full input-field"/>
                                    </div>
                                    <div>
                                        <label htmlFor="purity" className="block text-sm font-medium text-slate-700">Pureté (%)</label>
                                        <input type="number" name="purity" value={currentCheck.purity ?? ''} onChange={handleInputChange} className="mt-1 block w-full input-field"/>
                                    </div>
                                    <div>
                                        <label htmlFor="moistureContent" className="block text-sm font-medium text-slate-700">Teneur en Eau (%)</label>
                                        <input type="number" name="moistureContent" value={currentCheck.moistureContent ?? ''} onChange={handleInputChange} className="mt-1 block w-full input-field"/>
                                    </div>
                                    <div>
                                        <label htmlFor="thousandSeedWeight" className="block text-sm font-medium text-slate-700">Poids/1000 Grains (g)</label>
                                        <input type="number" name="thousandSeedWeight" value={currentCheck.thousandSeedWeight ?? ''} onChange={handleInputChange} className="mt-1 block w-full input-field"/>
                                    </div>
                                </div>
                                <div className="flex justify-end space-x-3 pt-4">
                                    <button onClick={handleCloseModal} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button>
                                    <button onClick={handleSave} className="px-4 py-2 bg-rose-600 text-white rounded-md hover:bg-rose-700">Sauvegarder</button>
                                </div>
                            </div>
                        );
                    })()}
                </Modal>
            )}

            {isHistoryModalOpen && historyLotData && (
                 <Modal isOpen={isHistoryModalOpen} onClose={() => setIsHistoryModalOpen(false)} title={`Fiche d'Identité du Lot: ${historyLotData.lotId}`}>
                    <div className="space-y-6">
                        <div className="p-4 bg-slate-50 rounded-lg">
                            <h3 className="text-lg font-semibold text-slate-800">Informations du Lot</h3>
                            <p className="text-slate-600"><strong>Espèce:</strong> { lotMap.get(historyLotData.lotId) ? speciesMap.get(lotMap.get(historyLotData.lotId)!.speciesId)?.commonName : 'N/A' }</p>
                        </div>
                        
                        <div>
                             <h3 className="text-lg font-semibold text-slate-800 mb-2">Évolution des Indicateurs Qualité</h3>
                             <div className="w-full h-80 pr-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={historyLotData.checks} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                                        <YAxis label={{ value: 'Valeur (%)', angle: -90, position: 'insideLeft' }} />
                                        <Tooltip />
                                        <Legend />
                                        <Line type="monotone" connectNulls dataKey="germinationRate" name="Taux Germination" stroke="#e11d48" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }}/>
                                        <Line type="monotone" connectNulls dataKey="purity" name="Pureté" stroke="#3b82f6" strokeWidth={2} />
                                        <Line type="monotone" connectNulls dataKey="moistureContent" name="Teneur en Eau" stroke="#f59e0b" strokeWidth={2} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-lg font-semibold text-slate-800 mb-2">Historique des Contrôles</h3>
                             <div className="max-h-64 overflow-y-auto">
                                <table className="min-w-full divide-y divide-slate-200">
                                    <thead className="bg-slate-50 sticky top-0">
                                        <tr>
                                            <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                                            <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Germ. (%)</th>
                                            <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Pureté (%)</th>
                                            <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Humid. (%)</th>
                                            <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Poids/1000g</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-slate-200">
                                        {historyLotData.checks.map(check => (
                                            <tr key={check.id}>
                                                <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-600">{check.date}</td>
                                                <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-600">{check.germinationRate ?? 'N/A'}</td>
                                                <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-600">{check.purity ?? 'N/A'}</td>
                                                <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-600">{check.moistureContent ?? 'N/A'}</td>
                                                <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-600">{check.thousandSeedWeight ?? 'N/A'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                 </Modal>
            )}
        </div>
    );
};

const HistoryIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
    </svg>
);


export default QualityControl;