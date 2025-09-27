
import React, { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadialBarChart, RadialBar, Text } from 'recharts';
// FIX: Imported Species type to be used for explicit map typing.
import type { MockData, Role, Species } from '../types';
import { getAIInsights } from '../services/geminiService';
import Card from './shared/Card';
import Spinner from './shared/Spinner';
import Modal from './shared/Modal';

declare const html2canvas: any;
declare const jspdf: any;

interface DashboardProps {
    data: MockData;
    setData: (data: MockData) => void;
    currentUserRole: Role;
}

const srsInfoMap: { [key: string]: { id: string; dranef: string; province: string } } = {
    'SRS Azrou': { id: 'srs-01', dranef: 'Fès-Meknès', province: 'Ifrane' },
    'SRS Sidi Amira': { id: 'srs-02', dranef: 'Marrakech Safi', province: 'Essaouira' },
    'SRS Chefchaouen': { id: 'srs-03', dranef: 'Tanger Tétouan Al Houceima', province: 'Chefchaouen' },
    'SRS Marrakech': { id: 'srs-04', dranef: 'Marrakech Safi', province: 'Marrakech' },
};

const AIInsightsCard: React.FC<{
    onGenerate: () => void;
    insights: string | null;
    isLoading: boolean;
    error: string | null;
}> = ({ onGenerate, insights, isLoading, error }) => {

    const parseInsights = (text: string) => {
        return text.split('\n\n').map((line, index) => {
            const parts = line.split('** : ');
            if (parts.length === 2) {
                const title = parts[0].replace(/\*\*/g, '');
                const content = parts[1];
                return (
                    <li key={index} className="mb-3 pl-2 border-l-4 border-rose-200">
                        <strong className="font-semibold text-slate-800">{title}</strong>: <span className="text-slate-600">{content}</span>
                    </li>
                );
            }
            return <li key={index} className="mb-2">{line}</li>;
        });
    };

    return (
        <Card className="md:col-span-2 lg:col-span-1">
            <div className="flex items-start justify-between">
                <h2 className="text-xl font-semibold text-slate-700 mb-4">Aperçus de l'IA</h2>
                <LightbulbIcon/>
            </div>
             <div className="min-h-[150px] flex flex-col justify-center">
                {isLoading ? (
                    <div className="flex items-center justify-center">
                        <Spinner />
                        <p className="ml-3 text-slate-500">Analyse en cours...</p>
                    </div>
                ) : error ? (
                    <p className="text-center text-red-500">{error}</p>
                ) : insights ? (
                    <ul className="space-y-2 text-sm">
                        {parseInsights(insights)}
                    </ul>
                ) : (
                    <div className="text-center">
                        <p className="text-slate-500 mb-4">Obtenez des recommandations basées sur vos données.</p>
                        <button 
                            onClick={onGenerate}
                            className="px-4 py-2 bg-rose-600 text-white rounded-md hover:bg-rose-700 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
                        >
                            Générer
                        </button>
                    </div>
                )}
            </div>
        </Card>
    );
};

const RequestStatusCard: React.FC<{
    coverage: number;
    deficits: { speciesName: string; deficit: number }[];
    surpluses: { speciesName: string; surplus: number }[];
}> = ({ coverage, deficits, surpluses }) => {
    
    const getCoverageColor = (value: number) => {
        if (value < 30) return '#ef4444'; // red-500
        if (value < 70) return '#f59e0b'; // amber-500
        return '#e11d48'; // rose-600
    };

    const coverageColor = getCoverageColor(coverage);

    const radialData = [
        { name: 'coverage', value: coverage, fill: coverageColor }
    ];

    return (
        <Card className="md:col-span-2 lg:col-span-3">
            <h2 className="text-xl font-semibold text-slate-700 mb-4">Statut des Demandes</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="w-full h-48 relative">
                    <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart 
                            innerRadius="70%" 
                            outerRadius="90%" 
                            data={radialData} 
                            startAngle={90} 
                            endAngle={-270}
                            barSize={20}
                        >
                            <RadialBar 
                                background={{ fill: '#e2e8f0' }}
                                dataKey="value"
                                cornerRadius={10}
                            />
                             <text
                                x="50%"
                                y="50%"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                className="text-3xl font-bold"
                                style={{ fill: coverageColor }}
                            >
                                {`${coverage.toFixed(0)}%`}
                            </text>
                            <text
                                x="50%"
                                y="65%"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                className="text-sm text-slate-500"
                            >
                                Couverts
                            </text>
                        </RadialBarChart>
                    </ResponsiveContainer>
                </div>
                <div>
                    <h3 className="font-semibold text-slate-800 mb-2 flex items-center">
                        {/* FIX: Replaced missing icon component with SVG definition */}
                        <AlertTriangleIcon className="text-amber-500 mr-2"/> Espèces en Déficit
                    </h3>
                    <ul className="text-sm space-y-1 max-h-36 overflow-y-auto pr-2">
                        {deficits.length > 0 ? deficits.map(d => (
                            <li key={d.speciesName} className="flex justify-between items-center bg-amber-50 p-1.5 rounded">
                                <span className="text-slate-600">{d.speciesName}</span>
                                <span className="font-bold text-amber-600">-{d.deficit.toFixed(1)} kg</span>
                            </li>
                        )) : <p className="text-slate-500 text-center py-4">Aucun déficit.</p>}
                    </ul>
                </div>
                 <div>
                    <h3 className="font-semibold text-slate-800 mb-2 flex items-center">
                        {/* FIX: Replaced missing icon component with SVG definition */}
                        <CheckCircleIcon className="text-rose-500 mr-2"/> Espèces en Surplus
                    </h3>
                    <ul className="text-sm space-y-1 max-h-36 overflow-y-auto pr-2">
                       {surpluses.length > 0 ? surpluses.map(s => (
                            <li key={s.speciesName} className="flex justify-between items-center bg-rose-50 p-1.5 rounded">
                                <span className="text-slate-600">{s.speciesName}</span>
                                <span className="font-bold text-rose-600">+{s.surplus.toFixed(1)} kg</span>
                            </li>
                        )) : <p className="text-slate-500 text-center py-4">Aucun surplus notable.</p>}
                    </ul>
                </div>
            </div>
        </Card>
    );
};


const Dashboard: React.FC<DashboardProps> = ({ data, setData, currentUserRole }) => {
    const [aiInsights, setAiInsights] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState<boolean>(false);
    const [aiError, setAiError] = useState<string | null>(null);
    
    const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
    const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
    type GroupBy = 'species' | 'dranef' | 'detailed';
    const [analysisGroupBy, setAnalysisGroupBy] = useState<GroupBy>('species');

    const roleSrsInfo = useMemo(() => {
        if (!currentUserRole || currentUserRole === 'Central SSP') return null;
        return srsInfoMap[currentUserRole];
    }, [currentUserRole]);


    const { 
        totalStockKg, totalLots, pendingQc, speciesCount,
        requestsVsStockData, overallCoverage, speciesInDeficit, speciesInSurplus
    } = useMemo(() => {
        if (!data) return { 
            totalStockKg: 0, totalLots: 0, pendingQc: 0, speciesCount: 0,
            requestsVsStockData: [], overallCoverage: 0, speciesInDeficit: [], speciesInSurplus: []
        };
        
        const srsId = roleSrsInfo?.id;
        
        const visibleStockItems = srsId ? data.stockItems.filter(item => item.srsId === srsId) : data.stockItems;
        const visibleLots = srsId ? data.lots.filter(lot => lot.srsId === srsId) : data.lots;
        const visibleLotIds = new Set(visibleLots.map(l => l.id));
        const visibleQualityChecks = srsId ? data.qualityChecks.filter(qc => visibleLotIds.has(qc.lotId)) : data.qualityChecks;
        const visibleSeedRequests = roleSrsInfo ? data.seedRequests.filter(need => need.province === roleSrsInfo.province) : data.seedRequests;
        
        const { species } = data;
        // FIX: Explicitly typed the Map to help TypeScript with type inference.
        const speciesMap = new Map<string, Species>(species.map(s => [s.id, s]));

        // Basic stats
        const _totalStockKg = visibleStockItems.reduce((acc, item) => acc + item.quantityKg, 0);
        const _totalLots = visibleLots.length;
        const _pendingQc = visibleQualityChecks.filter(qc => qc.result === 'Fail').length;
        const _speciesCount = species.length;

        // Needs vs Stock calculation
        const requestsBySpecies: Record<string, number> = visibleSeedRequests.reduce((acc, need) => {
            acc[need.speciesId] = (acc[need.speciesId] || 0) + need.calculatedSeedQuantityKg;
            return acc;
        }, {} as Record<string, number>);

        const stockBySpecies: Record<string, number> = visibleStockItems.reduce((acc, item) => {
            acc[item.speciesId] = (acc[item.speciesId] || 0) + item.quantityKg;
            return acc;
        }, {} as Record<string, number>);
        
        const allSpeciesIds = [...new Set([...Object.keys(requestsBySpecies), ...Object.keys(stockBySpecies)])];
        
        let totalNeeded = 0;
        let totalStockCoveringNeeds = 0;
        const _speciesInDeficit: { speciesName: string; deficit: number }[] = [];
        const _speciesInSurplus: { speciesName: string; surplus: number }[] = [];

        const _requestsVsStockData = allSpeciesIds.map(speciesId => {
            const needed = requestsBySpecies[speciesId] || 0;
            const stocked = stockBySpecies[speciesId] || 0;
            const speciesName = speciesMap.get(speciesId)?.commonName || 'Inconnu';
            const balance = stocked - needed;

            totalNeeded += needed;
            totalStockCoveringNeeds += Math.min(stocked, needed);

            if (balance < 0) {
                _speciesInDeficit.push({ speciesName, deficit: -balance });
            } else if (balance > 0 && needed > 0) { 
                 _speciesInSurplus.push({ speciesName, surplus: balance });
            }
            
            return {
                name: speciesName,
                "Demandé (kg)": needed,
                "En Stock (kg)": stocked,
            };
        })
        .filter(d => d["Demandé (kg)"] > 0)
        .sort((a, b) => b["Demandé (kg)"] - a["Demandé (kg)"])
        .slice(0, 10); 

        const _overallCoverage = totalNeeded > 0 ? (totalStockCoveringNeeds / totalNeeded) * 100 : 100;

        return { 
            totalStockKg: _totalStockKg, 
            totalLots: _totalLots, 
            pendingQc: _pendingQc, 
            speciesCount: _speciesCount,
            requestsVsStockData: _requestsVsStockData,
            overallCoverage: _overallCoverage,
            speciesInDeficit: _speciesInDeficit.sort((a,b) => b.deficit - a.deficit),
            speciesInSurplus: _speciesInSurplus.sort((a,b) => b.surplus - a.surplus)
        };

    }, [data, roleSrsInfo]);

    // FIX: Define a union type for analysis table rows to handle 'detailed' view having an extra 'species' property.
    type AnalysisRow = {
        key: string;
        needs: number;
        stock: number;
        balance: number;
        coverage: number;
        species?: string;
    };

    const analysisTableData: AnalysisRow[] = useMemo(() => {
        if (!data) return [];
        const { srs } = data;

        const srsId = roleSrsInfo?.id;
        
        const visibleStockItems = srsId ? data.stockItems.filter(item => item.srsId === srsId) : data.stockItems;
        const visibleSeedRequests = roleSrsInfo ? data.seedRequests.filter(need => need.province === roleSrsInfo.province) : data.seedRequests;
        
        const { species } = data;
        // FIX: Explicitly typed the Map to help TypeScript with type inference.
        const speciesMap = new Map<string, string>(species.map(s => [s.id, s.commonName]));
        // FIX: Explicitly typed the Map to help TypeScript with type inference.
        const srsMap = new Map<string, { dranef: string; province: string }>(srs.map(s => [s.id, { dranef: s.dranef, province: s.province }]));

        const combined: Record<string, { needs: number; stock: number; speciesName: string; dranef: string; province: string; speciesId: string }> = {};

        visibleSeedRequests.forEach(need => {
            const key = `${need.dranef}|${need.province}|${need.speciesId}`;
            if (!combined[key]) {
                combined[key] = {
                    needs: 0,
                    stock: 0,
                    speciesName: speciesMap.get(need.speciesId) || 'Inconnu',
                    dranef: need.dranef,
                    province: need.province,
                    speciesId: need.speciesId
                };
            }
            combined[key].needs += need.calculatedSeedQuantityKg;
        });

        visibleStockItems.forEach(item => {
            const srsInfo = srsMap.get(item.srsId);
            if (srsInfo) {
                const key = `${srsInfo.dranef}|${srsInfo.province}|${item.speciesId}`;
                 if (!combined[key]) {
                    combined[key] = {
                        needs: 0,
                        stock: 0,
                        speciesName: speciesMap.get(item.speciesId) || 'Inconnu',
                        dranef: srsInfo.dranef,
                        province: srsInfo.province,
                        speciesId: item.speciesId
                    };
                }
                combined[key].stock += item.quantityKg;
            }
        });

        const flatData = Object.values(combined).filter(d => d.needs > 0 || d.stock > 0);

        let groupedData: Record<string, { needs: number; stock: number }> = {};
        if (analysisGroupBy === 'species') {
            groupedData = flatData.reduce((acc, item) => {
                if (!acc[item.speciesName]) acc[item.speciesName] = { needs: 0, stock: 0 };
                acc[item.speciesName].needs += item.needs;
                acc[item.speciesName].stock += item.stock;
                return acc;
            }, {} as Record<string, { needs: number; stock: number }>);
        } else if (analysisGroupBy === 'dranef') {
            groupedData = flatData.reduce((acc, item) => {
                if (!acc[item.dranef]) acc[item.dranef] = { needs: 0, stock: 0 };
                acc[item.dranef].needs += item.needs;
                acc[item.dranef].stock += item.stock;
                return acc;
            }, {} as Record<string, { needs: number; stock: number }>);
        } else { // 'detailed'
             return flatData.map(item => ({
                key: `${item.province} (${item.dranef.substring(0,4)})`,
                species: item.speciesName,
                needs: item.needs,
                stock: item.stock,
                balance: item.stock - item.needs,
                coverage: item.needs > 0 ? (item.stock / item.needs) * 100 : (item.stock > 0 ? Infinity : 100)
            })).sort((a,b) => a.key.localeCompare(b.key));
        }
        
        return Object.entries(groupedData).map(([key, { needs, stock }]) => ({
            key,
            needs,
            stock,
            balance: stock - needs,
            coverage: needs > 0 ? (stock / needs) * 100 : (stock > 0 ? Infinity : 100)
        })).sort((a,b) => b.needs - a.needs);

    }, [data, analysisGroupBy, roleSrsInfo]);


    const handleGenerateInsights = async () => {
        if (!data) return;
        setIsGenerating(true);
        setAiError(null);
        try {
            const summary = {
                totalStockKg,
                totalLots,
                pendingQc,
                speciesCount,
                deficits: speciesInDeficit.slice(0, 3), 
            };
            const insights = await getAIInsights(summary);
            setAiInsights(insights);
        } catch (err) {
            setAiError("Impossible de générer les aperçus. Veuillez réessayer.");
            console.error(err);
        } finally {
            setIsGenerating(false);
        }
    };

    const exportToPdf = async () => {
        const printableArea = document.querySelector<HTMLElement>('.print-area');
        if (!printableArea) {
            console.error("Printable area not found!");
            return;
        }

        setIsGeneratingPdf(true);

        const titleElement = printableArea.querySelector<HTMLElement>('.print-title');
        const buttonBar = printableArea.querySelector<HTMLElement>('.no-print');

        if (titleElement) titleElement.style.display = 'block';
        if (buttonBar) buttonBar.style.display = 'none';

        try {
            const canvas = await html2canvas(printableArea, { scale: 2 });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jspdf.jsPDF({
                orientation: 'landscape',
                unit: 'pt',
                format: 'a4'
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const imgProps = pdf.getImageProperties(imgData);
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
            
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`analyse_demandes_stock_${analysisGroupBy}.pdf`);
        } catch (error) {
            console.error("Error generating PDF:", error);
            alert("Une erreur est survenue lors de la génération du PDF.");
        } finally {
            if (titleElement) titleElement.style.display = '';
            if (buttonBar) buttonBar.style.display = '';
            setIsGeneratingPdf(false);
        }
    };

    const exportToCsv = () => {
        let headers = [];
        if (analysisGroupBy === 'detailed') {
            headers = ['Province (DRANEF)', 'Espèce', 'Demandes (kg)', 'Stock (kg)', 'Bilan (kg)', 'Taux de Couverture (%)'];
        } else {
            headers = [analysisGroupBy === 'species' ? 'Espèce' : 'DRANEF', 'Demandes (kg)', 'Stock (kg)', 'Bilan (kg)', 'Taux de Couverture (%)'];
        }

        const dataToExport = analysisTableData.map(row => {
            const coverage = isFinite(row.coverage) ? `${row.coverage.toFixed(0)}%` : 'N/A';
             if (analysisGroupBy === 'detailed') {
                // FIX: Use non-null assertion for `row.species` as it's guaranteed to exist in 'detailed' view.
                return [row.key, row.species!, row.needs.toFixed(2), row.stock.toFixed(2), row.balance.toFixed(2), coverage];
            }
            return [row.key, row.needs.toFixed(2), row.stock.toFixed(2), row.balance.toFixed(2), coverage];
        });

        const csvContent = "data:text/csv;charset=utf-8," 
            + [headers.join(';'), ...dataToExport.map(e => e.join(';'))].join('\n');
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `analyse_demandes_stock_${analysisGroupBy}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const StatCard: React.FC<{ icon: React.ReactNode; title: string; value: string | number; color: string }> = ({ icon, title, value, color }) => (
        <Card>
            <div className="flex items-center">
                <div className={`p-3 rounded-full mr-4 ${color}`}>
                    {icon}
                </div>
                <div>
                    <p className="text-sm text-slate-500">{title}</p>
                    <p className="text-2xl font-bold text-slate-800">{value}</p>
                </div>
            </div>
        </Card>
    );

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Tableau de bord {currentUserRole !== 'Central SSP' && `- ${currentUserRole}`}</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                 <StatCard 
                    // FIX: Replaced missing icon component with SVG definition
                    icon={<InventoryIcon />} 
                    title="Stock Total (kg)" 
                    value={totalStockKg.toFixed(2)}
                    color="bg-blue-100 text-blue-600"
                />
                <StatCard 
                    // FIX: Replaced missing icon component with SVG definition
                    icon={<LotIcon />} 
                    title="Lots Actifs" 
                    value={totalLots}
                    color="bg-rose-100 text-rose-600"
                />
                <StatCard 
                    // FIX: Replaced missing icon component with SVG definition
                    icon={<QualityIcon />} 
                    title="Contrôles Non Conformes" 
                    value={pendingQc}
                    color="bg-yellow-100 text-yellow-600"
                />
                <StatCard 
                    // FIX: Replaced missing icon component with SVG definition
                    icon={<SpeciesIcon />} 
                    title="Espèces Gérées" 
                    value={speciesCount}
                    color="bg-purple-100 text-purple-600"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <RequestStatusCard 
                    coverage={overallCoverage}
                    deficits={speciesInDeficit}
                    surpluses={speciesInSurplus}
                />
                 <AIInsightsCard 
                    onGenerate={handleGenerateInsights}
                    insights={aiInsights}
                    isLoading={isGenerating}
                    error={aiError}
                />
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <h2 className="text-xl font-semibold text-slate-700 mb-4">Demandes vs. Stock par Espèce (Top 10)</h2>
                    <div className="w-full h-[450px]">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart 
                                layout="vertical" 
                                data={requestsVsStockData} 
                                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                <XAxis type="number" tick={{ fill: '#475569' }} />
                                <YAxis 
                                    type="category" 
                                    dataKey="name" 
                                    width={150} 
                                    tick={{ fill: '#475569', fontSize: 12 }} 
                                    interval={0}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#ffffff',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '0.5rem',
                                    }}
                                    cursor={{ fill: 'rgba(241, 245, 249, 0.5)' }}
                                />
                                <Legend />
                                <Bar dataKey="Demandé (kg)" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={14} />
                                <Bar dataKey="En Stock (kg)" fill="#fb7185" radius={[0, 4, 4, 0]} barSize={14}/>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card>
                     <div className="flex items-start justify-between">
                        <h2 className="text-xl font-semibold text-slate-700 mb-4">Analyse & Exportation</h2>
                        {/* FIX: Replaced missing icon component with SVG definition */}
                        <ChartBarIcon />
                    </div>
                    <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
                        <p className="text-slate-500 mb-4 text-center">Analysez en profondeur la couverture des demandes et exportez vos données.</p>
                        <button 
                            onClick={() => setIsAnalysisModalOpen(true)}
                            className="px-6 py-3 bg-rose-600 text-white font-semibold rounded-lg hover:bg-rose-700 transition-colors shadow-md focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2 flex items-center"
                        >
                           {/* FIX: Replaced missing icon component with SVG definition */}
                           <SearchIcon className="mr-2" /> Lancer l'Analyse Détaillée
                        </button>
                    </div>
                </Card>
            </div>
            {isAnalysisModalOpen && (
                <Modal isOpen={isAnalysisModalOpen} onClose={() => setIsAnalysisModalOpen(false)} title="Analyse Détaillée: Demandes vs. Stock">
                    <div className="print-area">
                        <h2 className="print-title">Analyse Détaillée: Demandes vs. Stock</h2>
                        <div className="bg-slate-100 p-3 rounded-lg flex items-center justify-between no-print">
                           <div className="flex items-center space-x-4">
                                <span className="font-semibold text-slate-600">Grouper par:</span>
                                <div className="flex space-x-2">
                                    {(['species', 'dranef', 'detailed'] as GroupBy[]).map(group => (
                                         <button 
                                            key={group}
                                            onClick={() => setAnalysisGroupBy(group)}
                                            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${analysisGroupBy === group ? 'bg-rose-600 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-200'}`}
                                         >
                                             {group === 'species' ? 'Espèce' : group === 'dranef' ? 'DRANEF' : 'Détaillée'}
                                         </button>
                                    ))}
                                </div>
                           </div>
                           <div className="flex items-center space-x-2">
                                {/* FIX: Replaced missing icon component with SVG definition */}
                                <button onClick={exportToCsv} className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center"><FileExcelIcon className="mr-1.5"/>Exporter CSV</button>
                                <button 
                                    onClick={exportToPdf} 
                                    disabled={isGeneratingPdf}
                                    className="px-3 py-1.5 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center disabled:bg-red-400 disabled:cursor-not-allowed"
                                >
                                    {/* FIX: Replaced missing icon component with SVG definition */}
                                    <FilePdfIcon className="mr-1.5"/>
                                    {isGeneratingPdf ? 'Génération...' : 'Exporter PDF'}
                                </button>
                           </div>
                        </div>

                        <div className="mt-4 max-h-[55vh] overflow-y-auto">
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-slate-50 sticky top-0">
                                    <tr>
                                        {analysisGroupBy === 'detailed' ? (
                                            <>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Province (DRANEF)</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Espèce</th>
                                            </>
                                        ) : (
                                            <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">{analysisGroupBy === 'species' ? 'Espèce' : 'DRANEF'}</th>
                                        )}
                                        <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Demandes (kg)</th>
                                        <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Stock (kg)</th>
                                        <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Bilan (kg)</th>
                                        <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Couverture</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                    {analysisTableData.map((row, index) => {
                                        const balanceColor = row.balance < 0 ? 'text-red-600' : 'text-rose-600';
                                        const coverageColor = row.coverage < 50 ? 'bg-red-100 text-red-800' : row.coverage < 100 ? 'bg-yellow-100 text-yellow-800' : 'bg-rose-100 text-rose-800';
                                        const coverageText = isFinite(row.coverage) ? `${row.coverage.toFixed(0)}%` : 'N/A';
                                        
                                        return (
                                            <tr key={index} className="hover:bg-slate-50">
                                                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-slate-800">{row.key}</td>
                                                {analysisGroupBy === 'detailed' && <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600">{row.species}</td>}
                                                <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600">{row.needs.toFixed(2)}</td>
                                                <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600">{row.stock.toFixed(2)}</td>
                                                <td className={`px-4 py-3 whitespace-nowrap text-sm font-semibold ${balanceColor}`}>{row.balance.toFixed(2)}</td>
                                                <td className="px-4 py-3 whitespace-nowrap text-sm">
                                                    <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${coverageColor}`}>{coverageText}</span>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                     {analysisTableData.length === 0 && (
                                        <tr>
                                            <td colSpan={analysisGroupBy === 'detailed' ? 6 : 5} className="text-center py-8 text-slate-500">Aucune donnée à analyser.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
};

// --- ICONS ---
const LightbulbIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-1.414 1.414M21 12h-1M4 12H3m3.343-5.657l-1.414-1.414m12.728 12.728l-1.414-1.414M12 6.343A3.657 3.657 0 008.343 10c0 2.022 1.634 3.657 3.657 3.657s3.657-1.635 3.657-3.657A3.657 3.657 0 0012 6.343z" />
    </svg>
);

const AlertTriangleIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${className}`} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l6.172 11.02a1.75 1.75 0 01-1.534 2.631H3.626a1.75 1.75 0 01-1.534-2.631L8.257 3.099zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
    </svg>
);

const CheckCircleIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${className}`} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
    </svg>
);

const InventoryIcon = () => (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4M4 7s-4 2-4 4s4 4 4 4m16-8s4 2 4 4s-4 4-4 4"></path></svg>
);

const LotIcon = () => (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
);

const QualityIcon = () => (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
);

const SpeciesIcon = () => (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 7.172a4 4 0 00-5.656 0M9.172 16.828a4 4 0 005.656 0M9 12a2 2 0 104 0 2 2 0 00-4 0z"></path></svg>
);

const ChartBarIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
);

const SearchIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${className}`} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
    </svg>
);

const FileExcelIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${className}`} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M4 2a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V4a2 2 0 00-2-2H4zm6.293 8.293a1 1 0 011.414 0L14 12.586l2.293-2.293a1 1 0 011.414 1.414L15.414 14l2.293 2.293a1 1 0 01-1.414 1.414L14 15.414l-2.293 2.293a1 1 0 01-1.414-1.414L12.586 14l-2.293-2.293a1 1 0 010-1.414zM4.5 6a.5.5 0 000 1h4a.5.5 0 000-1h-4z" clipRule="evenodd" />
    </svg>
);

const FilePdfIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${className}`} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M4 2a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V4a2 2 0 00-2-2H4zm3 4a1 1 0 011-1h.5a1 1 0 011 1v.5a.5.5 0 00.5.5h1a.5.5 0 00.5-.5V7a1 1 0 112 0v.5a.5.5 0 00.5.5h.5a1 1 0 110 2h-1.5a1.5 1.5 0 010-3H8a1 1 0 011-1h.5a1 1 0 110 2H8a1 1 0 01-1-1V7zm5 0a1 1 0 011-1h1a1 1 0 110 2h-1a1 1 0 01-1-1zM7 11a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
    </svg>
);

// FIX: Added default export to resolve module import error in App.tsx
export default Dashboard;