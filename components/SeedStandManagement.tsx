import React, { useState, useMemo, useEffect } from 'react';
import type { MockData, SeedStand, Region, Species } from '../types';
import Card from './shared/Card';
import Table from './shared/Table';
import type { Column } from './shared/Table';
import Modal from './shared/Modal';

interface SeedStandManagementProps {
    data: MockData;
    setData: (data: MockData) => void;
}

const DRANEFS = [
    "Fès-Meknès",
    "Marrakech Safi",
    "Tanger Tétouan Al Houceima",
    "Rabat Sale Kenitra",
    "ORIENTAL",
    "SOUS MASSA",
    "GUELMIM OUED NOUN",
    "LAAYOUNE SAKIA LHAMRA",
    "DAKHELA OUED DAHAB",
    "BENI MELAL KHENIFRA",
].sort();

const getSpeciesAbbreviation = (scientificName: string): string => {
    if (!scientificName) return 'XX';
    const words = scientificName.split(' ');
    // For names like "Pinus pinaster var maghrebiana", we want the first two letters.
    if (words.length > 2 && (words[2] === 'var' || words[2] === 'ssp')) {
        return (words[0].substring(0,1) + words[1].substring(0,1)).toUpperCase();
    }
    if (words.length > 1) {
        return (words[0].substring(0,1) + words[1].substring(0,1)).toUpperCase();
    }
    return scientificName.substring(0, 2).toUpperCase();
};


const SeedStandManagement: React.FC<SeedStandManagementProps> = ({ data, setData }) => {
    const { seedStands: allSeedStands, regions, species } = data;
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentItem, setCurrentItem] = useState<Partial<SeedStand> | null>(null);
    const [selectedGenus, setSelectedGenus] = useState<string>('');
    const [isClassified, setIsClassified] = useState(true);

    const { regionMap, speciesMap, genera, speciesByGenus } = useMemo(() => {
        const regionMap = new Map(regions.map(r => [r.id, r]));
        const speciesMap = new Map(species.map(s => [s.id, s]));
        const genera = [...new Set(species.map(s => s.genus))].sort();
        const speciesByGenus = new Map<string, Species[]>();
        species.forEach(s => {
            const list = speciesByGenus.get(s.genus) || [];
            list.push(s);
            speciesByGenus.set(s.genus, list);
        });
        return { regionMap, speciesMap, genera, speciesByGenus };
    }, [regions, species]);
    
    // Auto-generate code for new items
    useEffect(() => {
        if (!isModalOpen || !currentItem || currentItem.id) return; // Only for new items

        const { name, regionId, speciesId } = currentItem;
        const region = regionId ? regionMap.get(regionId) : null;
        const selectedSpecies = speciesId ? speciesMap.get(speciesId) : null;

        if (!region || !selectedSpecies) {
            setCurrentItem(prev => ({...prev, id: ''}));
            return;
        };

        const regionCode = region.code;
        const speciesAbbr = getSpeciesAbbreviation(selectedSpecies.scientificName);
        let newId = '';

        if(isClassified) {
            const prefix = `${regionCode}-${speciesAbbr}-`;
            let maxSeq = 0;
            allSeedStands.forEach(ss => {
                if (ss.id.startsWith(prefix)) {
                    const seqStr = ss.id.split('-').pop();
                    const seq = seqStr ? parseInt(seqStr, 10) : 0;
                    if (!isNaN(seq) && seq > maxSeq) {
                        maxSeq = seq;
                    }
                }
            });
            const newSeq = (maxSeq + 1).toString().padStart(3, '0');
            newId = `${prefix}${newSeq}`;
        } else {
            if (!name) {
                setCurrentItem(prev => ({...prev, id: ''}));
                return;
            };
            const sanitizedName = name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 15);
            newId = `${regionCode}-${speciesAbbr}-${sanitizedName}`;
        }
        
        setCurrentItem(prev => ({...prev, id: newId}));

    }, [isClassified, currentItem?.name, currentItem?.regionId, currentItem?.speciesId, isModalOpen]);


    const filteredSeedStands = useMemo(() => {
        return allSeedStands.filter(item => {
            const region = regionMap.get(item.regionId);
            const species = speciesMap.get(item.speciesId);
            const searchTermLower = searchTerm.toLowerCase();
            return (
                item.name.toLowerCase().includes(searchTermLower) ||
                item.id.toLowerCase().includes(searchTermLower) ||
                item.dranef.toLowerCase().includes(searchTermLower) ||
                (region && region.name.toLowerCase().includes(searchTermLower)) ||
                (species && species.commonName.toLowerCase().includes(searchTermLower))
            );
        });
    }, [allSeedStands, searchTerm, regionMap, speciesMap]);
    
    const handleOpenModal = (item: SeedStand | null = null) => {
        if (item) {
            const species = speciesMap.get(item.speciesId);
            setSelectedGenus(species?.genus || '');
            setCurrentItem({ ...item });
        } else {
            setSelectedGenus('');
            setIsClassified(true);
            setCurrentItem({});
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setCurrentItem(null);
        setSelectedGenus('');
    };

    const handleSave = () => {
        if (!currentItem || !currentItem.id || !currentItem.name || !currentItem.speciesId || !currentItem.regionId) {
            alert("Veuillez remplir tous les champs requis.");
            return;
        }

        const isEditing = allSeedStands.some(ss => ss.id === (currentItem as SeedStand).id);
        let newSeedStands;

        if (isEditing) {
            newSeedStands = allSeedStands.map(p => p.id === currentItem.id ? currentItem as SeedStand : p);
        } else {
             if (allSeedStands.some(ss => ss.id === currentItem.id)) {
                alert(`Le code '${currentItem.id}' existe déjà. Veuillez en choisir un autre.`);
                return;
            }
            const newSeedStand: SeedStand = { ...currentItem } as SeedStand;
            newSeedStands = [newSeedStand, ...allSeedStands];
        }
        setData({ ...data, seedStands: newSeedStands });
        handleCloseModal();
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer ce peuplement ?')) {
            const newSeedStands = allSeedStands.filter(p => p.id !== id);
            setData({ ...data, seedStands: newSeedStands });
        }
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setCurrentItem(prev => prev ? { ...prev, [name]: value } : null);
    };

    const handleGenusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedGenus(e.target.value);
        setCurrentItem(prev => prev ? { ...prev, speciesId: '' } : null);
    };

    const columns: Column<SeedStand>[] = [
        { Header: 'Code ppl semencier', accessor: 'id' },
        { Header: 'Nom du peuplement', accessor: 'name' },
        { Header: 'DRANEF', accessor: 'dranef' },
        { Header: 'Espèce', accessor: (row) => speciesMap.get(row.speciesId)?.commonName || 'N/A' },
        { Header: 'Région', accessor: (row) => regionMap.get(row.regionId)?.name || 'N/A' },
        {
            Header: 'Actions',
            accessor: 'id',
            Cell: ({ row }) => (
                <div className="flex space-x-2">
                    <button onClick={() => handleOpenModal(row)} className="text-blue-600 hover:text-blue-900" title="Modifier">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2
0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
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
            <h1 className="text-3xl font-bold text-slate-800">Gestion des Peuplements Semenciers</h1>
            <Card>
                <div className="flex justify-between items-center mb-4">
                     <input
                        type="text"
                        placeholder="Rechercher..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full md:w-1/3 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                    <button 
                        onClick={() => handleOpenModal()}
                        className="px-4 py-2 bg-rose-600 text-white rounded-md hover:bg-rose-700 transition-colors shadow focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2">
                        Ajouter un Peuplement
                    </button>
                </div>
                <Table columns={columns} data={filteredSeedStands} />
            </Card>

            {isModalOpen && currentItem && (
                <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={currentItem.id ? 'Modifier le Peuplement Semencier' : 'Nouveau Peuplement Semencier'}>
                     <div className="space-y-4">
                        {!currentItem.id && (
                             <div className="flex items-center space-x-4 p-3 bg-slate-50 rounded-md">
                                <label className="block text-sm font-medium text-slate-700">Type de peuplement:</label>
                                <label className="flex items-center">
                                    <input type="radio" name="isClassified" checked={isClassified} onChange={() => setIsClassified(true)} className="form-radio h-4 w-4 text-rose-600"/>
                                    <span className="ml-2 text-sm text-slate-700">Classé (Catalogué)</span>
                                </label>
                                 <label className="flex items-center">
                                    <input type="radio" name="isClassified" checked={!isClassified} onChange={() => setIsClassified(false)} className="form-radio h-4 w-4 text-rose-600"/>
                                    <span className="ml-2 text-sm text-slate-700">Non classé</span>
                                </label>
                            </div>
                        )}
                        <div>
                            <label htmlFor="id" className="block text-sm font-medium text-slate-700">Code ppl semencier</label>
                            <input 
                                type="text" 
                                name="id" 
                                value={currentItem.id || ''} 
                                readOnly
                                className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm bg-slate-100 cursor-not-allowed"
                            />
                        </div>
                         <div>
                            <label htmlFor="name" className="block text-sm font-medium text-slate-700">Nom du peuplement</label>
                            <input type="text" name="name" value={currentItem.name || ''} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm"/>
                        </div>
                        <div>
                            <label htmlFor="dranef" className="block text-sm font-medium text-slate-700">DRANEF</label>
                            <select name="dranef" value={currentItem.dranef || ''} onChange={handleInputChange} className="mt-1 block w-full pl-3 pr-10 py-2 border-slate-300 focus:outline-none focus:ring-rose-500 focus:border-rose-500 sm:text-sm rounded-md">
                                <option value="">Sélectionner une DRANEF</option>
                                {DRANEFS.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                         <div>
                            <label className="block text-sm font-medium text-slate-700">Genre</label>
                            <select value={selectedGenus} onChange={handleGenusChange} className="mt-1 block w-full pl-3 pr-10 py-2 border-slate-300 focus:outline-none focus:ring-rose-500 focus:border-rose-500 sm:text-sm rounded-md">
                                <option value="">Sélectionner un genre</option>
                                {genera.map(g => <option key={g} value={g}>{g}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="speciesId" className="block text-sm font-medium text-slate-700">Espèce</label>
                            <select name="speciesId" value={currentItem.speciesId || ''} onChange={handleInputChange} disabled={!selectedGenus} className="mt-1 block w-full pl-3 pr-10 py-2 border-slate-300 focus:outline-none focus:ring-rose-500 focus:border-rose-500 sm:text-sm rounded-md disabled:bg-slate-50">
                                <option value="">Sélectionner une espèce</option>
                                {selectedGenus && speciesByGenus.get(selectedGenus)?.map(s => <option key={s.id} value={s.id}>{s.commonName}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="regionId" className="block text-sm font-medium text-slate-700">Région de provenance</label>
                            <select name="regionId" value={currentItem.regionId || ''} onChange={handleInputChange} className="mt-1 block w-full pl-3 pr-10 py-2 border-slate-300 focus:outline-none focus:ring-rose-500 focus:border-rose-500 sm:text-sm rounded-md">
                                <option value="">Sélectionner une région</option>
                                {regions.map(r => <option key={r.id} value={r.id}>{r.name} ({r.code})</option>)}
                            </select>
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

export default SeedStandManagement;