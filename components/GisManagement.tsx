import React, { useState, useCallback, useMemo, useEffect } from 'react';
import type { MockData, GisLayer, NotificationType } from '../types';
import Card from './shared/Card';
import { MapContainer, TileLayer, GeoJSON, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import Spinner from './shared/Spinner';

interface GisManagementProps {
    data: MockData;
    setData: (data: MockData) => void;
    showNotification: (notification: NotificationType) => void;
}

// Map component to handle bounds fitting
const MapEffects: React.FC<{ bounds: L.LatLngBounds | null }> = ({ bounds }) => {
    const map = useMap();
    useEffect(() => {
        if (bounds && bounds.isValid()) {
            map.fitBounds(bounds, { padding: [50, 50] });
        }
    }, [bounds, map]);
    return null;
};


const GisManagement: React.FC<GisManagementProps> = ({ data, setData, showNotification }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [parsingLayers, setParsingLayers] = useState<string[]>([]);
    const [boundsToFit, setBoundsToFit] = useState<L.LatLngBounds | null>(null);
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
      setIsClient(true);
    }, []);

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault(); e.stopPropagation(); setIsDragging(true);
    };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault(); e.stopPropagation(); setIsDragging(false);
    };
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault(); e.stopPropagation();
    };

    const parseFiles = useCallback(async (files: FileList) => {
        const fileGroups = Array.from(files).reduce((acc, file) => {
            const baseName = file.name.substring(0, file.name.lastIndexOf('.')).toLowerCase();
            if (!acc[baseName]) acc[baseName] = [];
            acc[baseName].push(file);
            return acc;
        }, {} as Record<string, File[]>);

        for (const fileGroup of Object.values(fileGroups)) {
            const mainFile = fileGroup.find(f => ['.shp', '.kmz', '.kml', '.geojson', '.json'].some(ext => f.name.toLowerCase().endsWith(ext)));
            if (!mainFile) continue;

            const tempId = `gis-temp-${Date.now()}-${Math.random()}`;
            let newLayer: GisLayer | null = null;
            let geoJSON = null;

            try {
                const ext = mainFile.name.split('.').pop()!.toLowerCase();
                let format: GisLayer['format'] | null = null;
                const name = mainFile.name;
                
                setParsingLayers(prev => [...prev, tempId]);

                 if (ext === 'shp') {
                    format = 'SHP';
                    const shp = await import('shpjs');
                    const { ZipWriter, BlobReader, Uint8ArrayWriter } = await import('@zip.js/zip.js');
                    
                    const shpFile = fileGroup.find(f => f.name.toLowerCase().endsWith('.shp'));
                    if (!shpFile) throw new Error('Fichier Shapefile (.shp) manquant dans le groupe.');

                    const zipWriter = new ZipWriter(new Uint8ArrayWriter());
                    for (const file of fileGroup) {
                        await zipWriter.add(file.name, new BlobReader(file));
                    }
                    const zipUint8Array = await zipWriter.close();
                    
                    geoJSON = await shp.parseZip(zipUint8Array.buffer);

                } else if (ext === 'kmz') {
                    format = 'KMZ';
                    const { ZipReader, BlobReader, TextWriter } = await import('@zip.js/zip.js');
                    const { kml } = await import('@tmcw/togeojson');
                    const zipReader = new ZipReader(new BlobReader(mainFile));
                    const entries = await zipReader.getEntries();
                    const kmlEntry = entries.find(e => e.filename.toLowerCase().endsWith('.kml'));
                    if (!kmlEntry || kmlEntry.directory) throw new Error('Aucun fichier KML trouvé dans l\'archive KMZ.');
                    const kmlText = await (kmlEntry as any).getData(new TextWriter());
                    const kmlDom = new DOMParser().parseFromString(kmlText, 'text/xml');
                    geoJSON = kml(kmlDom);
                    await zipReader.close();
                } else if (ext === 'kml') {
                    format = 'KML';
                    const { kml } = await import('@tmcw/togeojson');
                    const kmlText = await mainFile.text();
                    const kmlDom = new DOMParser().parseFromString(kmlText, 'text/xml');
                    geoJSON = kml(kmlDom);
                } else if (ext === 'geojson' || ext === 'json') {
                    format = 'GeoJSON';
                    geoJSON = JSON.parse(await mainFile.text());
                }

                if (format && geoJSON) {
                    newLayer = {
                        id: tempId,
                        name,
                        format,
                        importDate: new Date().toISOString().split('T')[0],
                        fileSize: Math.round(fileGroup.reduce((sum, f) => sum + f.size, 0) / 1024),
                        geoJSON,
                        isVisible: false,
                    };
                    
                    setData({ ...data, gisLayers: [newLayer!, ...data.gisLayers] });
                    showNotification({ message: `Couche '${name}' importée avec succès.`, type: 'success' });
                }

            } catch (error) {
                console.error("File parsing error:", error);
                showNotification({ message: `Erreur lors de l'import de ${mainFile.name}.`, type: 'error' });
            } finally {
                 setParsingLayers(prev => prev.filter(id => id !== tempId));
            }
        }
    }, [data, setData, showNotification]);
    

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault(); e.stopPropagation(); setIsDragging(false);
        if (e.dataTransfer.files?.length) parseFiles(e.dataTransfer.files);
    }, [parseFiles]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.length) parseFiles(e.target.files);
        e.target.value = ''; // Reset input
    };

    const handleDeleteLayer = (id: string) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cette couche ?')) {
             setData({ ...data, gisLayers: data.gisLayers.filter(layer => layer.id !== id) });
             showNotification({ message: 'Couche supprimée.', type: 'info' });
        }
    };
    
    const toggleVisibility = (id: string) => {
        const newLayers = data.gisLayers.map(l => {
            if (l.id === id) {
                return { ...l, isVisible: !l.isVisible };
            }
            return l;
        });

        setData({ ...data, gisLayers: newLayers });

        const visibleLayers = newLayers.filter(l => l.isVisible && l.geoJSON);

        if (visibleLayers.length > 0) {
            try {
                const featureGroup = L.featureGroup();
                visibleLayers.forEach(layer => {
                    featureGroup.addLayer(L.geoJSON(layer.geoJSON));
                });
                const bounds = featureGroup.getBounds();
                if (bounds.isValid()) {
                    setBoundsToFit(bounds);
                } else {
                    setBoundsToFit(null);
                }
            } catch (e) {
                console.error("Could not get combined bounds for visible layers", e);
                setBoundsToFit(null);
            }
        } else {
            setBoundsToFit(null);
        }
    };

    const sortedLayers = useMemo(() => 
        [...data.gisLayers].sort((a, b) => new Date(b.importDate).getTime() - new Date(a.importDate).getTime())
    , [data.gisLayers]);

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Gestion et Visualisation SIG</h1>
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-10rem)]">
                <div className="lg:col-span-1 flex flex-col gap-6">
                    <Card>
                        <h2 className="text-xl font-semibold text-slate-700 mb-4">Importer une Couche</h2>
                        <div 
                            onDragEnter={handleDragEnter} onDragLeave={handleDragLeave} onDragOver={handleDragOver} onDrop={handleDrop}
                            className={`relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${isDragging ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 hover:border-emerald-400'}`}
                            onClick={() => document.getElementById('file-upload-input')?.click()}
                        >
                            <input type="file" id="file-upload-input" multiple className="hidden" onChange={handleFileSelect} accept=".shp,.shx,.dbf,.prj,.cpg,.kmz,.kml,.geojson,.json"/>
                             <div className="flex flex-col items-center">
                                <UploadIcon className="w-10 h-10 text-slate-400 mb-2" />
                                <p className="text-slate-600 font-semibold">Glissez-déposez vos fichiers</p>
                                <p className="text-sm text-slate-500 mt-1">ou cliquez pour sélectionner</p>
                                <p className="text-xs text-slate-400 mt-3">SHP (complet), KMZ, KML, GeoJSON</p>
                            </div>
                        </div>
                    </Card>
                    <Card className="flex-grow flex flex-col">
                        <h2 className="text-xl font-semibold text-slate-700 mb-4">Couches Importées</h2>
                        <div className="flex-grow overflow-y-auto -mr-4 pr-4">
                            {sortedLayers.length > 0 ? (
                                <ul className="space-y-3">
                                    {sortedLayers.map(layer => (
                                         <li key={layer.id} className="p-3 bg-slate-50 rounded-lg flex items-center justify-between gap-2">
                                            <div className="flex items-center min-w-0">
                                                <LayerIcon format={layer.format} />
                                                <div className="ml-3 min-w-0">
                                                    <p className="text-sm font-semibold text-slate-800 truncate" title={layer.name}>{layer.name}</p>
                                                    <p className="text-xs text-slate-500">{layer.format} - {layer.fileSize} KB</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center flex-shrink-0">
                                                {parsingLayers.includes(layer.id) ? <Spinner /> : (
                                                    <>
                                                        <button onClick={() => toggleVisibility(layer.id)} className={`p-1 rounded-full hover:bg-slate-200 ${layer.isVisible ? 'text-emerald-500' : 'text-slate-400'}`} title={layer.isVisible ? 'Cacher' : 'Afficher'}>
                                                            {layer.isVisible ? <EyeIcon /> : <EyeOffIcon />}
                                                        </button>
                                                        <button onClick={() => handleDeleteLayer(layer.id)} className="p-1 rounded-full text-slate-400 hover:bg-slate-200 hover:text-red-600" title="Supprimer">
                                                            <TrashIcon />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                         </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="text-center py-10 text-slate-500">
                                    <p>Aucune couche importée.</p>
                                </div>
                            )}
                        </div>
                    </Card>
                </div>

                <div className="lg:col-span-2 h-full rounded-xl shadow-md overflow-hidden">
                    {isClient ? (
                        <MapContainer center={[31.7917, -7.0926]} zoom={6} scrollWheelZoom={true} className="h-full w-full">
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            {sortedLayers.map(layer => 
                                layer.isVisible && layer.geoJSON && (
                                    <GeoJSON key={layer.id} data={layer.geoJSON}>
                                        <Popup>{layer.name}</Popup>
                                    </GeoJSON>
                                )
                            )}
                            <MapEffects bounds={boundsToFit} />
                        </MapContainer>
                    ) : (
                        <div className="w-full h-full bg-slate-200 flex items-center justify-center">
                            <Spinner />
                            <p className="ml-4 text-slate-600">Chargement de la carte...</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- ICONS ---
const UploadIcon: React.FC<{className?: string}> = ({className}) => (<svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>);
const LayerIcon: React.FC<{format: GisLayer['format']}> = ({format}) => {
    const iconColor = {
        'SHP': 'text-blue-500',
        'KMZ': 'text-red-500',
        'KML': 'text-orange-500',
        'GeoJSON': 'text-green-500'
    }[format];
    return <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 flex-shrink-0 ${iconColor}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>;
};
const EyeIcon: React.FC = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>);
const EyeOffIcon: React.FC = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>);
const TrashIcon: React.FC = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>);

export default GisManagement;