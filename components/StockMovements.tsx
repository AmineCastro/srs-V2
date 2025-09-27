

import React, { useMemo } from 'react';
// FIX: Imported Lot type for explicit map typing.
import type { MockData, Role, Lot } from '../types';
import Card from './shared/Card';
import Table from './shared/Table';
import type { Column } from './shared/Table';

interface StockMovementsProps {
    data: MockData;
    currentUserRole: Role;
}

interface MovementRow {
    id: string; // speciesId
    speciesName: string;
    initialStock: number;
    entries: number;
    exits: number;
    currentStock: number;
}

const StockMovements: React.FC<StockMovementsProps> = ({ data, currentUserRole }) => {
    const { species, stockItems, distributions, purchaseRecords, lots, srs } = data;

    const movementData = useMemo(() => {
        const speciesMap = new Map(species.map(s => [s.id, s.commonName]));
        // FIX: Explicitly typed the Map to help TypeScript with type inference.
        const lotMap = new Map<string, Lot>(lots.map(l => [l.id, l]));
        const movementMap = new Map<string, MovementRow>();

        species.forEach(s => {
            movementMap.set(s.id, {
                id: s.id,
                speciesName: s.commonName,
                initialStock: 0,
                entries: 0,
                exits: 0,
                currentStock: 0,
            });
        });

        // Calculate current stock from all stock items
        stockItems.forEach(item => {
            const row = movementMap.get(item.speciesId);
            if (row) {
                row.currentStock += Number(item.quantityKg || 0);
            }
        });
        
        // Calculate total exits from distributions
        distributions.forEach(dist => {
            const stockItem = stockItems.find(si => si.id === dist.stockItemId);
            if (stockItem) {
                const row = movementMap.get(stockItem.speciesId);
                if (row) {
                    row.exits += Number(dist.quantityKg || 0);
                }
            }
        });

        // Calculate total entries from both purchases and harvests
        // 1. From purchases
        purchaseRecords.forEach(purchase => {
            const row = movementMap.get(purchase.speciesId);
            if(row) {
                row.entries += Number(purchase.quantityKg || 0);
            }
        });
        // 2. From harvests (by checking the stock items linked to harvest lots)
        stockItems.forEach(item => {
            const lot = lotMap.get(item.lotId);
            if (lot && lot.category === 'Récolte') {
                const row = movementMap.get(item.speciesId);
                if (row) {
                    row.entries += Number(item.quantityKg || 0);
                }
            }
        });
        
        // Calculate initial stock by working backwards
        movementMap.forEach(row => {
            row.initialStock = row.currentStock - row.entries + row.exits;
        });

        return Array.from(movementMap.values()).filter(
            row => row.initialStock !== 0 || row.entries !== 0 || row.exits !== 0 || row.currentStock !== 0
        ).sort((a, b) => a.speciesName.localeCompare(b.speciesName));

    }, [species, stockItems, distributions, purchaseRecords, lots]);

    const columns: Column<MovementRow>[] = [
        { Header: 'Espèce', accessor: 'speciesName' },
        { Header: 'Stock Initial (Kg)', accessor: (row) => row.initialStock.toFixed(2) },
        { Header: 'Semences Entrantes (Kg)', accessor: (row) => row.entries.toFixed(2) },
        { Header: 'Semences Sortantes (Kg)', accessor: (row) => row.exits.toFixed(2) },
        { Header: 'Stock Courant (Kg)', accessor: (row) => row.currentStock.toFixed(2) },
    ];

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Mouvements de Stock</h1>
            <Card>
                <div className="mb-4">
                    <p className="text-slate-600">Ce tableau récapitule les mouvements de stock pour l'année en cours.</p>
                </div>
                <Table columns={columns} data={movementData} />
            </Card>
        </div>
    );
};

export default StockMovements;