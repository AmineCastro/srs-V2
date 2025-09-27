
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { MockData, FructificationEvaluation, Srs, Species, TreeEvaluation, Role } from '../types';
import Card from './shared/Card';
import Spinner from './shared/Spinner';
import Table from './shared/Table';
import type { Column } from './shared/Table';
import Modal from './shared/Modal';

interface FructificationEvaluationProps {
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

const fructificationOptions = [
    { value: 1, label: 'Nulle (1)' }, { value: 2, label: 'Très faible (2)' },
    { value: 3, label: 'Faible (3)' }, { value: 4, label: 'Moyenne (4)' },
    { value: 5, label: 'Abondante (5)' },
];
const fruitsOnGroundOptions = [
    { value: 1, label: 'Nulle (1)' }, { value: 2, label: 'Très faible (2)' },
    { value: 3, label: 'Faible (3)' }, { value: 4, label: 'Moyenne (4)' },
    { value: 5, label: 'Elevée (5)' },
];

const RadioButtonGroup: React.FC<{
    options: string[]; name: string; selected: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}> = ({ options, name, selected, onChange }) => (
    <div className="flex flex-wrap gap-2">
        {options.map(option => (
            <label key={option} className={`px-3 py-1.5 text-sm rounded-md cursor-pointer transition-colors ${selected === option ? 'bg-rose-600 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                <input type="radio" name={name} value={option} checked={selected === option} onChange={onChange} className="sr-only" />
                {option}
            </label>
        ))}
    </div>
);


const FructificationEvaluationPage: React.FC<FructificationEvaluationProps> = ({ data, setData, currentUserRole }) => {
    const { fructificationEvaluations: allEvaluations, srs, species } = data;
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentEvaluation, setCurrentEvaluation] = useState<Partial<FructificationEvaluation> | null>(null);
    const [selectedGenus, setSelectedGenus] = useState('');

    const { srsMap, speciesMap, genera, speciesByGenus, fructificationDegreeMap } = useMemo(() => {
        const srsMap = new Map(srs.map(s => [s.id, s]));
        const speciesMap = new Map(species.map(s => [s.id, s]));
        const genera = [...new Set(species.map(s => s.genus))].sort();
        const speciesByGenus = new Map<string, Species[]>();
        species.forEach(s => {
            const list = speciesByGenus.get(s.genus) || [];
            list.push(s);
            speciesByGenus.set(s.genus, list);
        });
        const fructificationDegreeMap = Object.fromEntries(fructificationOptions.map(opt => [opt.value, opt.label]));
        return { srsMap, speciesMap, genera, speciesByGenus, fructificationDegreeMap };
    }, [srs, species]);
    
    const visibleEvaluations = useMemo(() => {
        if (currentUserRole === 'Central SSP') {
            return allEvaluations;
        }
        const srsId = srsIdMap[currentUserRole!];
        return allEvaluations.filter(item => item.srsId === srsId);
    }, [allEvaluations, currentUserRole]);


    const filteredEvaluations = useMemo(() => {
        return visibleEvaluations.filter(ev => {
            const srs = srsMap.get(ev.srsId);
            const species = speciesMap.get(ev.speciesId);
            const searchTermLower = searchTerm.toLowerCase();
            return (
                ev.standName.toLowerCase().includes(searchTermLower) ||
                (srs && srs.name.toLowerCase().includes(searchTermLower)) ||
                (species && species.commonName.toLowerCase().includes(searchTermLower))
            );
        });
    }, [visibleEvaluations, searchTerm, srsMap, speciesMap]);
    
    const handleOpenModal = (evaluation: FructificationEvaluation | null = null) => {
        if (evaluation) {
             const species = speciesMap.get(evaluation.speciesId);
            setSelectedGenus(species?.genus || '');
            setCurrentEvaluation({ ...evaluation });
        } else {
            setSelectedGenus('');
            setCurrentEvaluation({ treeEvaluations: [] });
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setCurrentEvaluation(null);
        setSelectedGenus('');
    };

    const handleSave = () => {
        if (!currentEvaluation) return;
        let newEvaluations;
        if (currentEvaluation.id) {
            newEvaluations = allEvaluations.map(e => e.id === currentEvaluation.id ? currentEvaluation as FructificationEvaluation : e);
        } else {
            const newEvaluation: FructificationEvaluation = {
                id: `FE-${Date.now()}`,
                evaluationDate: new Date().toISOString().split('T')[0],
                ...currentEvaluation,
            } as FructificationEvaluation;
            newEvaluations = [newEvaluation, ...allEvaluations];
        }
        setData({ ...data, fructificationEvaluations: newEvaluations });
        handleCloseModal();
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cette fiche d\'évaluation ?')) {
            const newEvaluations = allEvaluations.filter(e => e.id !== id);
            setData({ ...data, fructificationEvaluations: newEvaluations });
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setCurrentEvaluation(prev => prev ? { ...prev, [name]: value } : null);
    };
    
    const handleGenusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedGenus(e.target.value);
        setCurrentEvaluation(prev => prev ? { ...prev, speciesId: '' } : null);
    };

    const handleTreeDataChange = useCallback((index: number, field: keyof TreeEvaluation, value: any) => {
        if (!currentEvaluation || !currentEvaluation.treeEvaluations) return;
        
        const updatedTrees = [...currentEvaluation.treeEvaluations];
        const tree = { ...updatedTrees[index], [field]: value };

        // Auto-calculate total fruits
        const { fruitsOnSampledBranches = 0, sampledBranches = 0, totalFructiferousBranches = 0 } = tree;
        if (sampledBranches > 0) {
            tree.totalFruitsOnTree = Math.round((fruitsOnSampledBranches / sampledBranches) * totalFructiferousBranches);
        } else {
            tree.totalFruitsOnTree = 0;
        }

        updatedTrees[index] = tree;
        setCurrentEvaluation({ ...currentEvaluation, treeEvaluations: updatedTrees });
    }, [currentEvaluation]);

    const addTreeRow = () => {
        if (!currentEvaluation) return;
        const newTree: TreeEvaluation = {
            id: `tree-${Date.now()}`,
            fruitsOnGround: 1,
            fructificationIndex: 1
        };
        const treeEvaluations = [...(currentEvaluation.treeEvaluations || []), newTree];
        setCurrentEvaluation({ ...currentEvaluation, treeEvaluations });
    };

    const removeTreeRow = (id: string) => {
        if (!currentEvaluation || !currentEvaluation.treeEvaluations) return;
        const treeEvaluations = currentEvaluation.treeEvaluations.filter(t => t.id !== id);
        setCurrentEvaluation({ ...currentEvaluation, treeEvaluations });
    };

    const columns: Column<FructificationEvaluation>[] = [
        { Header: 'Date', accessor: 'evaluationDate' },
        { Header: 'Peuplement', accessor: 'standName' },
        { Header: 'Espèce', accessor: (row) => speciesMap.get(row.speciesId)?.commonName || 'N/A' },
        { Header: 'SRS', accessor: (row) => srsMap.get(row.srsId)?.name || 'N/A' },
        { Header: 'Fructification', accessor: (row) => row.overallFructification ? fructificationDegreeMap[row.overallFructification] : 'N/A' },
        { Header: 'Actions', accessor: 'id', Cell: ({ row }) => (
            <div className="flex space-x-2">
                <button onClick={() => handleOpenModal(row)} className="text-blue-600 hover:text-blue-900" title="Modifier/Voir"><PencilIcon /></button>
                <button onClick={() => handleDelete(row.id)} className="text-red-600 hover:text-red-900" title="Supprimer"><TrashIcon /></button>
            </div>
        )}
    ];

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Évaluation de la Fructification</h1>
            <Card>
                <div className="flex justify-between items-center mb-4">
                     <input
                        type="text"
                        placeholder="Rechercher par peuplement, espèce..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full md:w-1/3 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                    <button onClick={() => handleOpenModal()} className="px-4 py-2 bg-rose-600 text-white rounded-md hover:bg-rose-700 shadow focus:outline-none focus:ring-2 focus:ring-rose-500">
                        Nouvelle Fiche
                    </button>
                </div>
                <Table columns={columns} data={filteredEvaluations} />
            </Card>

            {isModalOpen && currentEvaluation && (
                <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={currentEvaluation.id ? 'Fiche d\'Évaluation' : 'Nouvelle Fiche d\'Évaluation'}>
                    <div className="space-y-4 text-sm">
                        {/* Section 1 */}
                        <fieldset className="p-4 border rounded-md">
                            <legend className="px-2 font-semibold text-slate-700">Informations Générales</legend>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div><label className="block text-slate-600">Date de la sortie</label><input type="date" name="evaluationDate" value={currentEvaluation.evaluationDate || ''} onChange={handleInputChange} className="mt-1 w-full input-field"/></div>
                                <div className="lg:col-span-2"><label className="block text-slate-600">Nom du peuplement</label><input type="text" name="standName" value={currentEvaluation.standName || ''} onChange={handleInputChange} className="mt-1 w-full input-field"/></div>
                                <div><label className="block text-slate-600">SRS</label>
                                    <select name="srsId" value={currentEvaluation.srsId || ''} onChange={handleInputChange} className="mt-1 w-full input-field">
                                        <option value="">Sélectionner</option>{srs.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                    </select>
                                </div>
                                <div className="lg:col-span-4"><label className="block text-slate-600">Participants</label><input type="text" name="participants" value={currentEvaluation.participants || ''} onChange={handleInputChange} className="mt-1 w-full input-field"/></div>
                                <div><label className="block text-slate-600">Coord. X</label><input type="number" name="locationX" value={currentEvaluation.locationX || ''} onChange={handleInputChange} className="mt-1 w-full input-field"/></div>
                                <div><label className="block text-slate-600">Coord. Y</label><input type="number" name="locationY" value={currentEvaluation.locationY || ''} onChange={handleInputChange} className="mt-1 w-full input-field"/></div>
                                <div><label className="block text-slate-600">Longitude</label><input type="text" name="longitude" value={currentEvaluation.longitude || ''} onChange={handleInputChange} className="mt-1 w-full input-field"/></div>
                                <div><label className="block text-slate-600">Latitude</label><input type="text" name="latitude" value={currentEvaluation.latitude || ''} onChange={handleInputChange} className="mt-1 w-full input-field"/></div>
                            </div>
                        </fieldset>

                        {/* Section 2 */}
                         <fieldset className="p-4 border rounded-md">
                            <legend className="px-2 font-semibold text-slate-700">Renseignements sur le peuplement</legend>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
                                <div><label className="block text-slate-600 mb-1">Genre</label>
                                    <select value={selectedGenus} onChange={handleGenusChange} className="w-full input-field">
                                        <option value="">Sélectionner</option>{genera.map(g => <option key={g} value={g}>{g}</option>)}
                                    </select>
                                </div>
                                <div><label className="block text-slate-600 mb-1">Espèce</label>
                                    <select name="speciesId" value={currentEvaluation.speciesId || ''} disabled={!selectedGenus} onChange={handleInputChange} className="w-full input-field disabled:bg-slate-50">
                                        <option value="">Sélectionner</option>{selectedGenus && speciesByGenus.get(selectedGenus)?.map(s => <option key={s.id} value={s.id}>{s.commonName}</option>)}
                                    </select>
                                </div>
                                <div><label className="block text-slate-600">Age</label><input type="number" name="age" value={currentEvaluation.age || ''} onChange={handleInputChange} className="mt-1 w-full input-field"/></div>
                                <div><label className="block text-slate-600">Densité (par ha)</label><input type="number" name="density" value={currentEvaluation.density || ''} onChange={handleInputChange} className="mt-1 w-full input-field"/></div>
                                <div className="lg:col-span-2"><label className="block text-slate-600 mb-2">État sanitaire</label><input type="text" name="healthStatus" value={currentEvaluation.healthStatus || ''} onChange={handleInputChange} className="w-full input-field"/></div>
                                <div className="lg:col-span-2"><label className="block text-slate-600 mb-2">Taux de régénération</label>
                                    <RadioButtonGroup options={['Faible', 'Moyen', 'Elevée']} name="regenerationRate" selected={currentEvaluation.regenerationRate || ''} onChange={(e) => setCurrentEvaluation(p => p ? {...p, regenerationRate: e.target.value as any} : null)}/>
                                </div>
                            </div>
                        </fieldset>

                        {/* Section 3 & 5 combined */}
                         <fieldset className="p-4 border rounded-md">
                             <legend className="px-2 font-semibold text-slate-700">Méthodologie & Résumé</legend>
                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                                <div><label className="block text-slate-600 mb-2">Méthode d'échantillonnage</label>
                                    <RadioButtonGroup options={['Par branches fructifères', 'Par classes de diamètre de branches']} name="samplingMethod" selected={currentEvaluation.samplingMethod || ''} onChange={(e) => setCurrentEvaluation(p => p ? {...p, samplingMethod: e.target.value as any} : null)}/>
                                </div>
                                <div><label className="block text-slate-600">Taille de l'échantillon</label><input type="number" name="sampleSize" value={currentEvaluation.sampleSize || ''} onChange={handleInputChange} className="mt-1 w-full input-field"/></div>
                                <div><label className="block text-slate-600">Degré de Fructification (Global)</label>
                                     <select name="overallFructification" value={currentEvaluation.overallFructification || ''} onChange={handleInputChange} className="mt-1 w-full input-field">
                                        <option value="">Non défini</option>{fructificationOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                </div>
                                <div className="lg:col-span-3"><label className="block text-slate-600 mb-2">Maturité des fruits</label>
                                    <RadioButtonGroup options={['Immatures', 'En cours de maturation', 'Mûrs', 'En cours de décomposition']} name="fruitMaturity" selected={currentEvaluation.fruitMaturity || ''} onChange={(e) => setCurrentEvaluation(p => p ? {...p, fruitMaturity: e.target.value as any} : null)}/>
                                </div>
                                 <div className="lg:col-span-3"><label className="block text-slate-600">Observations</label><textarea name="observations" value={currentEvaluation.observations || ''} onChange={handleInputChange} rows={3} className="mt-1 w-full input-field"/></div>
                             </div>
                         </fieldset>

                        {/* Section 4 */}
                         <fieldset className="p-4 border rounded-md">
                            <legend className="px-2 font-semibold text-slate-700">Évaluation de la fructification par arbre</legend>
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-xs">
                                    <thead className="text-left text-slate-600">
                                        <tr>
                                            <th className="p-2">N°</th><th className="p-2">X</th><th className="p-2">Y</th><th className="p-2">Circonf. (cm)</th><th className="p-2">Hauteur (m)</th>
                                            <th className="p-2" title="Nombre total de branches fructifères">Nb. branches fruct.</th>
                                            <th className="p-2" title="Nombre de branches échantillonnées">Nb. branches éch.</th>
                                            <th className="p-2" title="Nombre de fruits sur les branches échantillonnées">Nb. fruits éch.</th>
                                            <th className="p-2 font-bold" title="Nombre total de fruits sur l'arbre (calculé)">Total Fruits/Arbre</th>
                                            <th className="p-2">Fruits au sol</th><th className="p-2">Indice Fruct.</th><th className="p-2"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                    {currentEvaluation.treeEvaluations?.map((tree, index) => (
                                        <tr key={tree.id} className="border-t">
                                            <td className="p-2 font-semibold">{index + 1}</td>
                                            <td><input type="number" value={tree.x || ''} onChange={(e) => handleTreeDataChange(index, 'x', e.target.valueAsNumber)} className="w-16 input-field-sm"/></td>
                                            <td><input type="number" value={tree.y || ''} onChange={(e) => handleTreeDataChange(index, 'y', e.target.valueAsNumber)} className="w-16 input-field-sm"/></td>
                                            <td><input type="number" value={tree.circumference || ''} onChange={(e) => handleTreeDataChange(index, 'circumference', e.target.valueAsNumber)} className="w-20 input-field-sm"/></td>
                                            <td><input type="number" value={tree.height || ''} onChange={(e) => handleTreeDataChange(index, 'height', e.target.valueAsNumber)} className="w-16 input-field-sm"/></td>
                                            <td><input type="number" value={tree.totalFructiferousBranches || ''} onChange={(e) => handleTreeDataChange(index, 'totalFructiferousBranches', e.target.valueAsNumber)} className="w-20 input-field-sm"/></td>
                                            <td><input type="number" value={tree.sampledBranches || ''} onChange={(e) => handleTreeDataChange(index, 'sampledBranches', e.target.valueAsNumber)} className="w-20 input-field-sm"/></td>
                                            <td><input type="number" value={tree.fruitsOnSampledBranches || ''} onChange={(e) => handleTreeDataChange(index, 'fruitsOnSampledBranches', e.target.valueAsNumber)} className="w-20 input-field-sm"/></td>
                                            <td className="p-2 font-bold text-rose-700 bg-rose-50 text-center">{tree.totalFruitsOnTree || 0}</td>
                                            <td><select value={tree.fruitsOnGround} onChange={(e) => handleTreeDataChange(index, 'fruitsOnGround', parseInt(e.target.value))} className="input-field-sm w-full"><option disabled>Select...</option>{fruitsOnGroundOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></td>
                                            <td><select value={tree.fructificationIndex} onChange={(e) => handleTreeDataChange(index, 'fructificationIndex', parseInt(e.target.value))} className="input-field-sm w-full"><option disabled>Select...</option>{fructificationOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></td>
                                            <td><button onClick={() => removeTreeRow(tree.id)} className="text-red-500 hover:text-red-700 p-1"><TrashIcon size={4} /></button></td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                            <button onClick={addTreeRow} className="mt-4 px-3 py-1.5 text-sm bg-rose-100 text-rose-800 rounded-md hover:bg-rose-200">+ Ajouter un arbre</button>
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
const TrashIcon: React.FC<{ size?: number }> = ({ size = 5 }) => (<svg xmlns="http://www.w3.org/2000/svg" className={`h-${size} w-${size}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>);

export default FructificationEvaluationPage;