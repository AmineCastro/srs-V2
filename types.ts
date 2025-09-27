

export type Role = 'Central SSP' | 'SRS Azrou' | 'SRS Chefchaouen' | 'SRS Sidi Amira' | 'SRS Marrakech' | null;

export type Page = 'dashboard' 
  | 'seed-requests' 
  | 'evaluation-program' 
  | 'fructification-evaluation' 
  | 'station-needs'
  | 'harvest-and-lots' 
  | 'seed-treatment'
  | 'quality-control' 
  | 'stock-entries'
  | 'stock-exits'
  | 'stock-movements'
  | 'reporting'
  | 'species-management'
  | 'region-management'
  | 'provider-management'
  | 'srs-management'
  | 'seed-stand-management'
  | 'gis-management';

export interface SeedRequest {
    id: string;
    dranef: string;
    province: string;
    supplyContract: string;
    perimeterName: string;
    entrepreneurId: string;
    speciesId: string;
    calculatedSeedQuantityKg: number;
    requestDate: string;
    status: 'Nouveau' | 'Validé' | 'Traité';
}

export interface EvaluationProgram {
    id: string;
    speciesId: string;
    srsId: string;
    province: string;
    programmedDate: string;
    realDate?: string;
    status: 'Planifié' | 'En Cours' | 'Terminé';
    seedStandId?: string;
}

export interface Species {
  id: string;
  scientificName: string;
  commonName: string;
  genus: string;
  group: string;
  seedingCoefficientKgPer1000Plants?: number;
  rawMaterialYield?: number; // Ratio of pure seed weight from raw harvest weight
  conservationDurationYears?: number;
}

export interface Region {
    id: string;
    code: string;
    name: string;
}

export interface Provenance {
  id: string;
  code: string;
  name: string;
  localisation: string;
  regionId: string;
  speciesId: string;
}

export interface Prestataire {
    id: string;
    name: string;
    address: string;
    phone: string;
}

export interface Srs {
    id: string;
    name: string;
    dranef: string;
    province: string;
}

export interface SeedStand {
    id: string; // N peup_VF
    name: string;
    dranef: string;
    speciesId: string;
    regionId: string;
}

export interface Lot {
  id: string;
  numberOfBags?: number;
  quantityKg: number; // Raw material weight for 'Récolte', seed weight for 'Achat'
  extractedSeedQuantityKg?: number;
  harvestYear: number;
  harvestDate: string;
  category: 'Récolte' | 'Achat';
  speciesId: string;
  provenanceId?: string;
  seedStandId?: string;
  srsId: string;
  prestataireId?: string;
  status: 'En traitement' | 'En stock' | 'Distribué';
}

export interface SeedTreatment {
  id: string;
  lotId: string;
  treatmentType: 'Stratification à froid' | 'Scarification mécanique' | 'Trempage' | 'Traitement fongicide';
  startDate: string;
  endDate: string;
  operator: string;
  status: 'Planifié' | 'En cours' | 'Terminé';
  observations?: string;
}

export interface QualityCheck {
  id: string;
  lotId: string;
  date: string;
  germinationRate?: number;
  purity?: number;
  moistureContent?: number;
  thousandSeedWeight?: number;
}

export interface StockItem {
  id: string;
  lotId: string;
  speciesId: string;
  quantityKg: number;
  entryDate: string;
  srsId: string;
}

export interface TreeEvaluation {
    id: string; // For react key
    x?: number;
    y?: number;
    circumference?: number;
    height?: number;
    totalFructiferousBranches?: number;
    sampledBranches?: number;
    fruitsOnSampledBranches?: number;
    totalFruitsOnTree?: number; // Calculated
    fruitsOnGround: 1 | 2 | 3 | 4 | 5;
    fructificationIndex: 1 | 2 | 3 | 4 | 5;
}

export interface FructificationEvaluation {
    id: string;
    evaluationDate: string;
    standName: string;
    srsId: string;
    programId?: string;
    
    participants: string;
    locationX?: number;
    locationY?: number;
    longitude?: string;
    latitude?: string;
    
    speciesId: string;
    age?: number;
    density?: number;
    regenerationRate?: 'Faible' | 'Moyen' | 'Elevée';
    healthStatus?: string;
    
    samplingMethod?: 'Par branches fructifères' | 'Par classes de diamètre de branches';
    sampleSize?: number;
    
    treeEvaluations: TreeEvaluation[];
    
    overallFructification?: 1 | 2 | 3 | 4 | 5;
    fruitMaturity?: 'Immatures' | 'En cours de maturation' | 'Mûrs' | 'En cours de décomposition';
    observations?: string;
}


export interface Distribution {
    id: string;
    stockItemId: string;
    quantityKg: number;
    destination: string;
    distributionDate: string;
}

export interface PurchaseRecord {
  id: string;
  purchaseType: 'Bon de commande' | 'Marché';
  purchaseOrderNumber: string;
  receptionReportNumber?: string;
  speciesId: string;
  prestataireId: string;
  entryDate: string;
  quantityKg: number;
  srsId: string;
  lotId: string; // The corresponding lot that was created for this purchase
  provenanceId: string;
}

export interface StationSeedNeed {
  id: string;
  srsId: string;
  speciesId: string;
  requestedQuantityKg: number;
  outgoingQuantity3YearsKg: number;
  oldStockGerminationRate: number;
  submissionDate: string;
}


export interface GisLayer {
    id: string;
    name: string;
    format: 'SHP' | 'KMZ' | 'KML' | 'GeoJSON';
    importDate: string;
    fileSize: number; // in KB
    geoJSON: any; // Could use a more specific type from @types/geojson
    isVisible: boolean;
}

export interface MockData {
    species: Species[];
    regions: Region[];
    provenances: Provenance[];
    srs: Srs[];
    seedStands: SeedStand[];
    lots: Lot[];
    seedTreatments: SeedTreatment[];
    qualityChecks: QualityCheck[];
    stockItems: StockItem[];
    fructificationEvaluations: FructificationEvaluation[];
    seedRequests: SeedRequest[];
    evaluationPrograms: EvaluationProgram[];
    prestataires: Prestataire[];
    distributions: Distribution[];
    purchaseRecords: PurchaseRecord[];
    stationSeedNeeds: StationSeedNeed[];
    gisLayers: GisLayer[];
}

export interface NotificationType {
  message: string;
  type: 'success' | 'error' | 'info';
}