import React, { useState, useMemo } from 'react';
import type { MockData, Role, Species, Lot, QualityCheck, StockItem } from '../types';
import Card from './shared/Card';
import Table from './shared/Table';
import type { Column } from './shared/Table';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

interface ReportingProps {
    data: MockData;
    currentUserRole: Role;
}

// Helper: Custom Tooltip for Charts
const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-white p-2 border border-slate-200 rounded-md shadow-lg">
                <p className="font-bold text-slate-700">{label}</p>
                {payload.map((pld: any, index: number) => (
                    <p key={index} style={{ color: pld.fill }}>
                        {`${pld.name}: ${pld.value.toFixed(2)} kg`}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

// Component for the first report card
const ReceptionDistributionCard: React.FC<{ data: MockData }> = ({ data }) => {
    const [year, setYear] = useState(new Date().getFullYear());
    const availableYears = useMemo(() => {
        const years = new Set<number>();
        data.lots.forEach(l => years.add(l.harvestYear));
        data.distributions.forEach(d => years.add(new Date(d.distributionDate).getFullYear()));
        return Array.from(years).sort((a,b) => b-a);
    }, [data.lots, data.distributions]);

    const chartData = useMemo(() => {
        const receptions = data.lots
            .filter(l => l.harvestYear === year && l.status !== 'En traitement')
            .reduce((sum, lot) => {
                const quantity = lot.category === 'Récolte' ? (lot.extractedSeedQuantityKg ?? 0) : lot.quantityKg;
                return sum + quantity;
            }, 0);

        const distributions = data.distributions
            .filter(d => new Date(d.distributionDate).getFullYear() === year)
            .reduce((sum, dist) => sum + dist.quantityKg, 0);

        return [{
            name: String(year),
            'Quantité Reçue (kg)': receptions,
            'Quantité Distribuée (kg)': distributions,
        }];
    }, [data.lots, data.distributions, year]);

    const coverage = chartData[0]['Quantité Reçue (kg)'] > 0 
        ? (chartData[0]['Quantité Distribuée (kg)'] / chartData[0]['Quantité Reçue (kg)']) * 100
        : 0;

    return (
        <Card>
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h2 className="text-xl font-semibold text-slate-700">Bilan Réceptions vs. Distributions</h2>
                    <p className="text-sm text-slate-500">Comparaison annuelle des semences entrantes et sortantes.</p>
                </div>
                <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="p-1 border border-slate-300 rounded-md text-sm">
                    {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
            </div>
            <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Bar dataKey="Quantité Reçue (kg)" fill="#10b981" />
                        <Bar dataKey="Quantité Distribuée (kg)" fill="#f43f5e" />
                    </BarChart>
                </ResponsiveContainer>
            </div>
             <p className="text-center text-sm text-slate-600 mt-2">
                Taux de distribution pour {year}: <span className="font-bold text-rose-600">{coverage.toFixed(1)}%</span>
            </p>
        </Card>
    );
};

// Component for Stock Synthesis Card
const StockSynthesisCard: React.FC<{ data: MockData }> = ({ data }) => {
    const tableData = useMemo(() => {
        const { species, stockItems, lots, qualityChecks } = data;
        // FIX: Explicitly typing maps to ensure correct type inference.
        const speciesMap = new Map<string, Species>(species.map(s => [s.id, s]));
        const lotMap = new Map<string, Lot>(lots.map(l => [l.id, l]));

        const stockBySpecies = stockItems.reduce((acc, item) => {
            acc[item.speciesId] = (acc[item.speciesId] || 0) + item.quantityKg;
            return acc;
        }, {} as Record<string, number>);

        return Object.keys(stockBySpecies).map(speciesId => {
            const lotsInStock = stockItems.filter(si => si.speciesId === speciesId).map(si => lotMap.get(si.lotId)).filter(Boolean) as Lot[];

            const latestQCsForLots = lotsInStock.map(lot => {
                return qualityChecks
                    .filter(qc => qc.lotId === lot.id)
                    .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
            }).filter(Boolean);
            
            const avgGermination = latestQCsForLots.length > 0
                ? latestQCsForLots.reduce((sum, qc) => sum + qc!.germinationRate, 0) / latestQCsForLots.length
                : null;
            
            const oldestLotDate = lotsInStock.length > 0 
                ? new Date(Math.min(...lotsInStock.map(l => new Date(l.harvestDate).getTime())))
                : null;
                
            const ageInDays = oldestLotDate ? Math.floor((new Date().getTime() - oldestLotDate.getTime()) / (1000 * 3600 * 24)) : null;

            return {
                id: speciesId,
                speciesName: speciesMap.get(speciesId)?.commonName || 'Inconnu',
                stock: stockBySpecies[speciesId],
                germination: avgGermination,
                age: ageInDays
            };
        }).sort((a,b) => b.stock - a.stock);
    }, [data]);

    type StockRow = (typeof tableData)[0];

    const columns: Column<StockRow>[] = [
        { Header: 'Espèce', accessor: 'speciesName'},
        { Header: 'Stock (kg)', accessor: 'stock', Cell: ({value}) => value.toFixed(2)},
        { Header: 'Taux Germ. Moyen (%)', accessor: 'germination', Cell: ({value}) => value ? value.toFixed(1) : 'N/A'},
        { Header: 'Âge Max Stock (jours)', accessor: 'age', Cell: ({value}) => value ? value.toLocaleString() : 'N/A'}
    ];

    return (
        <Card className="md:col-span-2">
            <h2 className="text-xl font-semibold text-slate-700 mb-4">Synthèse du Stock par Espèce</h2>
            <p className="text-sm text-slate-500 mb-4">Vue d'ensemble du stock actuel, de sa qualité et de son âge.</p>
            <div className="max-h-96 overflow-y-auto">
                <Table columns={columns} data={tableData} />
            </div>
        </Card>
    );
};

// Component for the quality analysis
const QualityAnalysisCard: React.FC<{ data: MockData }> = ({ data }) => {
    const qualityData = useMemo(() => {
        const { species, lots, qualityChecks } = data;
        // FIX: Explicitly typing maps to ensure correct type inference.
        const lotToSpeciesMap = new Map<string, string>(lots.map(l => [l.id, l.speciesId]));
        const speciesMap = new Map<string, string>(species.map(s => [s.id, s.commonName]));

        // FIX: Explicitly typing the accumulator in reduce to prevent type inference issues.
        const latestQCs = Object.values(qualityChecks.reduce((acc: Record<string, QualityCheck>, qc) => {
            if (!acc[qc.lotId] || new Date(qc.date) > new Date(acc[qc.lotId].date)) {
                acc[qc.lotId] = qc;
            }
            return acc;
        }, {} as Record<string, QualityCheck>));

        // FIX: Explicitly type the 'qc' parameter to ensure it's recognized as QualityCheck.
        const germinationBySpecies = latestQCs.reduce((acc, qc: QualityCheck) => {
            const speciesId = lotToSpeciesMap.get(qc.lotId);
            if (speciesId) {
                if (!acc[speciesId]) acc[speciesId] = { sum: 0, count: 0 };
                acc[speciesId].sum += qc.germinationRate;
                acc[speciesId].count++;
            }
            return acc;
        }, {} as Record<string, { sum: number, count: number }>);
        
        return Object.entries(germinationBySpecies)
            .map(([speciesId, {sum, count}]) => ({
                name: speciesMap.get(speciesId) || 'Inconnu',
                'Taux de Germination Moyen': parseFloat((sum/count).toFixed(2)),
            }))
            .filter(d => d.name !== 'Inconnu')
            .sort((a, b) => b['Taux de Germination Moyen'] - a['Taux de Germination Moyen'])
            .slice(0, 10);
    }, [data]);

     return (
        <Card>
            <h2 className="text-xl font-semibold text-slate-700 mb-4">Analyse de la Qualité</h2>
            <p className="text-sm text-slate-500 mb-4">Taux de germination moyen basé sur les derniers contrôles de chaque lot.</p>
            <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={qualityData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" domain={[0, 100]} label={{ value: '%', position: 'insideRight', offset: -10 }}/>
                        <YAxis dataKey="name" type="category" width={150} tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(value: number) => `${value}%`} />
                        <Bar dataKey="Taux de Germination Moyen" fill="#8884d8">
                            {qualityData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry['Taux de Germination Moyen'] > 85 ? '#10b981' : entry['Taux de Germination Moyen'] > 70 ? '#f59e0b' : '#ef4444'} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </Card>
    );
}

const Reporting: React.FC<ReportingProps> = ({ data, currentUserRole }) => {
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Rapports & Analyses</h1>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ReceptionDistributionCard data={data} />
                <QualityAnalysisCard data={data} />
            </div>
            
            <StockSynthesisCard data={data} />

        </div>
    );
};

export default Reporting;