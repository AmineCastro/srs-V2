import { GoogleGenAI, Type } from "@google/genai";
import type { MockData, Species, Region, Provenance, SeedStand, EvaluationProgram, Distribution, GisLayer, StationSeedNeed } from '../types';

// This is a placeholder. In a real environment, the API key would be set in the environment variables.
const FAKE_API_KEY = "mock_api_key_for_development";

// In a real application, you would use:
// const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
// For this example, we'll use a mocked implementation.

let cachedData: MockData | null = null;

const speciesList: Omit<Species, 'id' | 'genus' | 'group'>[] = [
    { scientificName: 'Eucalyptus woodwardii', commonName: 'Eucalyptus de Woodward' },
    { scientificName: 'Pinus brutia', commonName: 'Pin de Calabre' },
    { scientificName: 'Cassia sp.', commonName: 'Cassia' },
    { scientificName: 'Opuntia ficus-indica', commonName: 'Figuier de Barbarie' },
    { scientificName: 'Balanites aegyptiaca', commonName: 'Dattier du désert' },
    { scientificName: 'Nitraria retusa', commonName: 'Nitraria à feuilles rétuses' },
    { scientificName: 'Acacia horrida', commonName: 'Acacia horrida' },
    { scientificName: 'Eucalyptus cladocalyx', commonName: 'Gommier à fleurs' },
    { scientificName: 'Retama dasycarpa', commonName: 'Genêt à fruits velus' },
    { scientificName: 'Parkinsonia aculata', commonName: 'Palo Verde' },
    { scientificName: 'Schinus terebinthifolius', commonName: 'Faux-poivrier' },
    { scientificName: 'Lagunaria patersonii', commonName: 'Hibiscus de l\'île Norfolk' },
    { scientificName: 'Prosopis juliflora', commonName: 'Mesquite' },
    { scientificName: 'Tamarix aphylla', commonName: 'Tamaris articulé' },
    { scientificName: 'Prunus dulcis', commonName: 'Amandier' },
    { scientificName: 'Capparis spinosa', commonName: 'Câprier' },
    { scientificName: 'Eucalyptus rudis', commonName: 'Gommier des plaines inondables' },
    { scientificName: 'Lycium intricatum', commonName: 'Lyciet embrouillé' },
    { scientificName: 'Euphorbia dendroides', commonName: 'Euphorbe arborescente' },
    { scientificName: 'Eucalyptus torquata', commonName: 'Gommier corail' },
    { scientificName: 'Pinus canariensis', commonName: 'Pin des Canaries' },
    { scientificName: 'Ziziphus lotus', commonName: 'Jujubier sauvage' },
    { scientificName: 'Tetraclinis orientalis', commonName: 'Thuya de Barbarie' },
    { scientificName: 'Tetraclinis articulata', commonName: 'Thuya de Barbarie' },
    { scientificName: 'Taxus baccata', commonName: 'If commun' },
    { scientificName: 'Pinus roxburghii', commonName: 'Pin de Roxburgh' },
    { scientificName: 'Pinus radiata', commonName: 'Pin de Monterey' },
    { scientificName: 'Pinus pinea', commonName: 'Pin parasol' },
    { scientificName: 'Pinus pinaster moghrebiana', commonName: 'Pin maritime du Maghreb' },
    { scientificName: 'Pinus pinaster var. atlantica', commonName: 'Pin maritime de l\'Atlantique' },
    { scientificName: 'Pinus pinaster', commonName: 'Pin maritime' },
    { scientificName: 'Pinus nigra var. clusiana', commonName: 'Pin noir de Clusius' },
    { scientificName: 'Pinus nigra var. mauretanica', commonName: 'Pin noir de Maurétanie' },
    { scientificName: 'Pinus halepensis', commonName: 'Pin d\'Alep' },
    { scientificName: 'Juniperus thurifera', commonName: 'Genévrier thurifère' },
    { scientificName: 'Juniperus phoenicea', commonName: 'Genévrier de Phénicie' },
    { scientificName: 'Juniperus oxycedrus', commonName: 'Genévrier cade' },
    { scientificName: 'Cupressus glabra', commonName: 'Cyprès glabre' },
    { scientificName: 'Cupressus benthamii', commonName: 'Cyprès de Bentham' },
    { scientificName: 'Cupressus atlantica', commonName: 'Cyprès de l\'Atlas' },
    { scientificName: 'Cupressus arizonica', commonName: 'Cyprès de l\'Arizona' },
    { scientificName: 'Cupressus sempervirens', commonName: 'Cyprès de Provence' },
    { scientificName: 'Cupressus macrocarpa', commonName: 'Cyprès de Monterey' },
    { scientificName: 'Cupressus lusitanica', commonName: 'Cyprès du Portugal' },
    { scientificName: 'Celtis australis', commonName: 'Micocoulier de Provence' },
    { scientificName: 'Cedrus libani', commonName: 'Cèdre du Liban' },
    { scientificName: 'Cedrus atlantica', commonName: 'Cèdre de l\'Atlas' },
    { scientificName: 'Biota orientalis', commonName: 'Thuya d\'Orient' },
    { scientificName: 'Abies pinsapo', commonName: 'Sapin d\'Espagne' },
    { scientificName: 'Abies maroccana', commonName: 'Sapin du Maroc' },
    { scientificName: 'Schinus molle', commonName: 'Faux-poivrier' },
    { scientificName: 'Salix babylonica', commonName: 'Saule pleureur' },
    { scientificName: 'Robinia pseudoacacia', commonName: 'Robinier faux-acacia' },
    { scientificName: 'Quercus suber', commonName: 'Chêne-liège' },
    { scientificName: 'Quercus pyrenaica', commonName: 'Chêne des Pyrénées' },
    { scientificName: 'Quercus rotundifolia', commonName: 'Chêne vert' },
    { scientificName: 'Quercus fruticosa', commonName: 'Chêne buissonnant' },
    { scientificName: 'Quercus faginea', commonName: 'Chêne faginé' },
    { scientificName: 'Quercus coccifera', commonName: 'Chêne kermès' },
    { scientificName: 'Quercus borealis', commonName: 'Chêne rouge d\'Amérique' },
    { scientificName: 'Quercus aegilops', commonName: 'Chêne du Liban' },
    { scientificName: 'Prunus prostrata', commonName: 'Prunier prostré' },
    { scientificName: 'Populus nigra', commonName: 'Peuplier noir' },
    { scientificName: 'Populus euramericana', commonName: 'Peuplier hybride' },
    { scientificName: 'Populus euphratica', commonName: 'Peuplier de l\'Euphrate' },
    { scientificName: 'Populus alba', commonName: 'Peuplier blanc' },
    { scientificName: 'Pistacia terebinthus', commonName: 'Térébinthe' },
    { scientificName: 'Pistacia atlantica', commonName: 'Pistachier de l\'Atlas' },
    { scientificName: 'Olea europaea', commonName: 'Olivier' },
    { scientificName: 'Juglans regia', commonName: 'Noyer commun' },
    { scientificName: 'Fraxinus angustifolia', commonName: 'Frêne à feuilles étroites' },
    { scientificName: 'Eucalyptus tereticornis', commonName: 'Gommier des forêts' },
    { scientificName: 'Eucalyptus sideroxylon', commonName: 'Gommier à écorce de fer' },
    { scientificName: 'Eucalyptus robusta', commonName: 'Eucalyptus robuste' },
    { scientificName: 'Eucalyptus occidentalis', commonName: 'Gommier de l\'ouest' },
    { scientificName: 'Eucalyptus gomphocephala', commonName: 'Gommier tuart' },
    { scientificName: 'Eucalyptus globulus', commonName: 'Gommier bleu' },
    { scientificName: 'Eucalyptus camaldulensis', commonName: 'Gommier rouge' },
    { scientificName: 'Crataegus laciniata', commonName: 'Aubépine laciniée' },
    { scientificName: 'Ceratonia siliqua', commonName: 'Caroubier' },
    { scientificName: 'Casuarina stricta', commonName: 'Filao' },
    { scientificName: 'Casuarina glauca', commonName: 'Filao glauque' },
    { scientificName: 'Casuarina equisetifolia', commonName: 'Filao à feuilles de prêle' },
    { scientificName: 'Casuarina cunninghamiana', commonName: 'Filao de Cunningham' },
    { scientificName: 'Argania spinosa', commonName: 'Arganier' },
    { scientificName: 'Araucaria excelsa', commonName: 'Pin de Norfolk' },
    { scientificName: 'Acer opalus', commonName: 'Érable à feuilles d\'obier' },
    { scientificName: 'Acer monspessulanum', commonName: 'Érable de Montpellier' },
    { scientificName: 'Acacia raddiana', commonName: 'Acacia raddiana' },
    { scientificName: 'Acacia podalyriaefolia', commonName: 'Mimosa à feuilles de Podalyria' },
    { scientificName: 'Acacia mollissima', commonName: 'Mimosa noir' },
    { scientificName: 'Acacia melanoxylon', commonName: 'Mimosa à bois noir' },
    { scientificName: 'Acacia longifolia', commonName: 'Mimosa à longues feuilles' },
    { scientificName: 'Acacia gummifera', commonName: 'Gommier marocain' },
    { scientificName: 'Acacia farnesiana', commonName: 'Cassier' },
    { scientificName: 'Acacia dealbata', commonName: 'Mimosa d\'hiver' },
    { scientificName: 'Acacia cyclops', commonName: 'Acacia cyclops' },
    { scientificName: 'Acacia cyanophylla', commonName: 'Mimosa bleuâtre' },
    { scientificName: 'Acacia cultriformis', commonName: 'Mimosa couteau' },
    { scientificName: 'Acacia baileyana', commonName: 'Mimosa de Bailey' },
    { scientificName: 'Withania frutescens', commonName: 'Withania frutescens' },
    { scientificName: 'Viburnum tinus', commonName: 'Laurier-tin' },
    { scientificName: 'Ulmus campestris', commonName: 'Orme champêtre' },
    { scientificName: 'Ulex parviflorus', commonName: 'Ajonc de Provence' },
    { scientificName: 'Tipuana speciosa', commonName: 'Tipa' },
    { scientificName: 'Thymelaea tartonraira', commonName: 'Thymelaea tartonraira' },
    { scientificName: 'Thymelaea lythroides', commonName: 'Thymelaea lythroides' },
    { scientificName: 'Teline linifolia', commonName: 'Teline à feuilles de lin' },
    { scientificName: 'Sorbus torminalis', commonName: 'Alisier torminal' },
    { scientificName: 'Sorbus aria', commonName: 'Alisier blanc' },
    { scientificName: 'Smilax aspera', commonName: 'Salsepareille' },
    { scientificName: 'Salvia mellifera', commonName: 'Sauge noire' },
    { scientificName: 'Salvia ocheri', commonName: 'Sauge ocre' },
    { scientificName: 'Salvia apiana', commonName: 'Sauge blanche' },
    { scientificName: 'Rubus ulmifolius', commonName: 'Ronce à feuilles d\'orme' },
    { scientificName: 'Rosmarinus officinalis', commonName: 'Romarin officinal' },
    { scientificName: 'Rhus pentaphylla', commonName: 'Sumac à cinq feuilles' },
    { scientificName: 'Retama sphaerocarpa', commonName: 'Genêt à fruits sphériques' },
    { scientificName: 'Retama monosperma', commonName: 'Genêt blanc' },
    { scientificName: 'Pteridium aquilinum', commonName: 'Fougère aigle' },
    { scientificName: 'Pistacia lentiscus', commonName: 'Pistachier lentisque' },
    { scientificName: 'Phillyrea media', commonName: 'Filaire à feuilles moyennes' },
    { scientificName: 'Phillyrea angustifolia', commonName: 'Filaire à feuilles étroites' },
    { scientificName: 'Phillyrea angustifolia latifolia', commonName: 'Filaire à larges feuilles' },
    { scientificName: 'Myrtus communis', commonName: 'Myrte commun' },
    { scientificName: 'Morus alba', commonName: 'Mûrier blanc' },
    { scientificName: 'Mentha pulegium', commonName: 'Menthe pouliot' },
    { scientificName: 'Lavandula stoechas', commonName: 'Lavande stoechas' },
    { scientificName: 'Lavandula pedunculata var. atlantica', commonName: 'Lavande d\'atlantique' },
    { scientificName: 'Lavandula multifida', commonName: 'Lavande multifide' },
    { scientificName: 'Inula viscosa', commonName: 'Inule visqueuse' },
    { scientificName: 'Ilex aquifolium', commonName: 'Houx commun' },
    { scientificName: 'Globularia nainii', commonName: 'Globulaire de Nain' },
    { scientificName: 'Globularia alypum', commonName: 'Globulaire turbith' },
    { scientificName: 'Gleditsia triacanthos', commonName: 'Févier d\'Amérique' },
    { scientificName: 'Erica multiflora', commonName: 'Bruyère à nombreuses fleurs' },
    { scientificName: 'Erica arborea', commonName: 'Bruyère arborescente' },
    { scientificName: 'Cytisus arboreus', commonName: 'Cytise arborescent' },
    { scientificName: 'Colutea arborescens', commonName: 'Baguenaudier' },
    { scientificName: 'Cistus salviifolius', commonName: 'Ciste à feuilles de sauge' },
    { scientificName: 'Cistus populifolius', commonName: 'Ciste à feuilles de peuplier' },
    { scientificName: 'Cistus monspeliensis', commonName: 'Ciste de Montpellier' },
    { scientificName: 'Cistus libanotis', commonName: 'Ciste du Liban' },
    { scientificName: 'Cistus laurifolius', commonName: 'Ciste à feuilles de laurier' },
    { scientificName: 'Cistus ladanifer', commonName: 'Ciste ladanifère' },
    { scientificName: 'Cistus crispus', commonName: 'Ciste crépu' },
    { scientificName: 'Cistus albidus', commonName: 'Ciste cotonneux' },
    { scientificName: 'Chamaerops humilis', commonName: 'Palmier nain' },
    { scientificName: 'Chamaecyparis lawsoniana', commonName: 'Cyprès de Lawson' },
    { scientificName: 'Callistemon citrinum', commonName: 'Rince-bouteille' },
    { scientificName: 'Calycotome intermedia', commonName: 'Calycotome intermedia' },
    { scientificName: 'Calycotome villosa', commonName: 'Genêt velu' },
    { scientificName: 'Buxus balearica', commonName: 'Buis des Baléares' },
    { scientificName: 'Bupleurum spinosum', commonName: 'Buplèvre épineux' },
    { scientificName: 'Brachychiton populneus', commonName: 'Arbre bouteille' },
    { scientificName: 'Atriplex nummularia', commonName: 'Arroche nummulaire' },
    { scientificName: 'Astragalus armatus ssp. numidicus', commonName: 'Astragale de numidie' },
    { scientificName: 'Artemisia herba-alba', commonName: 'Armoise blanche' },
    { scientificName: 'Arbutus unedo', commonName: 'Arbousier' },
];

const processedSpecies: Species[] = speciesList.map((s, index) => {
    const species: Species = {
        ...s,
        id: `esp-${String(index + 1).padStart(3, '0')}`,
        genus: s.scientificName.split(' ')[0],
        group: 'Groupe par défaut'
    };

    if (s.scientificName.startsWith('Pinus')) species.group = 'Pinus';
    if (s.scientificName.startsWith('Cedrus')) species.group = 'Cedrus atlantica';
    if (s.scientificName.startsWith('Tetraclinis')) species.group = 'Tetraclinis articulata';
    
    // Add some coefficients for demonstration
    if (s.scientificName === 'Pinus halepensis') { // esp-034
        species.seedingCoefficientKgPer1000Plants = 0.5;
        species.group = 'Pinus halepensis';
        species.rawMaterialYield = 0.03; // 3% yield from cones
        species.conservationDurationYears = 5;
    }
    if (s.scientificName === 'Pinus brutia') { // esp-002
        species.seedingCoefficientKgPer1000Plants = 0.6;
        species.rawMaterialYield = 0.025; // 2.5% yield from cones, per user example
        species.conservationDurationYears = 5;
    }
    if (s.scientificName === 'Cedrus atlantica') { // esp-047
        species.seedingCoefficientKgPer1000Plants = 1.2;
        species.rawMaterialYield = 0.04; // 4% yield from cones
        species.conservationDurationYears = 7;
    }
    if (s.scientificName === 'Eucalyptus camaldulensis') { // esp-082
        species.seedingCoefficientKgPer1000Plants = 0.2;
        species.rawMaterialYield = 0.10; // 10% yield from capsules
        species.conservationDurationYears = 4;
    }
    if (s.scientificName === 'Quercus suber') { // esp-056
        species.seedingCoefficientKgPer1000Plants = 8.5; // Acorns are heavy
        species.rawMaterialYield = 0.70; // 70% yield after drying and cleaning
        species.conservationDurationYears = 1;
    }
     if (s.scientificName === 'Argania spinosa') { // esp-098
        species.seedingCoefficientKgPer1000Plants = 15.0; 
        species.rawMaterialYield = 0.015; // 1.5% yield from fruit to kernel
        species.conservationDurationYears = 2;
    }
     if (s.scientificName === 'Pinus canariensis') { // esp-021
        species.group = 'Pinus canariensis';
    }
    if (s.scientificName === 'Pinus pinaster moghrebiana') { // esp-029
        species.group = 'Pinus pinaster moghrebiana';
    }


    return species;
});

const regions: Region[] = [
    { id: 'reg-I1', code: 'I1', name: 'Rif Atlantique' },
    { id: 'reg-I2', code: 'I2', name: 'Rif Occidental' },
    { id: 'reg-I3', code: 'I3', name: 'Rif Oriental' },
    { id: 'reg-II1', code: 'II1', name: 'Plaine Moulouya' },
    { id: 'reg-II2', code: 'II2', name: 'Hauts Plateaux' },
    { id: 'reg-III1', code: 'III1', name: 'Maâmora' },
    { id: 'reg-III2', code: 'III2', name: 'Plateau Central' },
    { id: 'reg-IV1', code: 'IV1', name: 'Moyen Atlas Occidental' },
    { id: 'reg-IV2', code: 'IV2', name: 'Moyen Atlas Oriental' },
    { id: 'reg-IV3', code: 'IV3', name: 'Moyen Atlas Steppique' },
    { id: 'reg-IX', code: 'IX', name: 'Le Sahara' },
    { id: 'reg-V1', code: 'V1', name: 'Messeta Atlantique' },
    { id: 'reg-V2', code: 'V2', name: 'Messeta Continentale' },
    { id: 'reg-VI1', code: 'VI1', name: 'Haut Atlas Occidental' },
    { id: 'reg-VI2', code: 'VI2', name: 'Haut Atlas Central' },
    { id: 'reg-VI3', code: 'VI3', name: 'Haut Atlas Oriental' },
    { id: 'reg-VII1', code: 'VII1', name: 'Souss Nord' },
    { id: 'reg-VII2', code: 'VII2', name: 'Souss Sud' },
    { id: 'reg-VIII', code: 'VIII', name: 'Le Présahara' },
];

const provenances: Provenance[] = [
    { id: 'prov-01', code: 'IV2-TA-Barajmdaz', name: 'Baraj mdaz', localisation: 'Adrei', regionId: 'reg-IV2', speciesId: 'esp-024' },
    { id: 'prov-02', code: 'IV1-TA-Bouyaguer', name: 'Bouyaguer', localisation: 'Agouray', regionId: 'reg-IV1', speciesId: 'esp-024' },
    { id: 'prov-03', code: 'I3-ES-Aknoul', name: 'Aknoul', localisation: 'Aknoul', regionId: 'reg-I3', speciesId: 'esp-078' },
    { id: 'prov-04', code: 'IV1-CA-SidiMguild', name: 'Sidi M\'guild', localisation: 'Azrou', regionId: 'reg-IV1', speciesId: 'esp-047' },
    { id: 'prov-05', code: 'I2-PPM-Talassemtane', name: 'Talassemtane', localisation: 'Parc National de Talassemtane', regionId: 'reg-I2', speciesId: 'esp-029' },
    { id: 'prov-06', code: 'VII1-AS-IdaGnidif', name: 'Ida Ougnidif', localisation: 'Ida Ougnidif', regionId: 'reg-VII1', speciesId: 'esp-098' },
];

// Helper to extract region code from "Name (Code)" format
const getRegionCode = (regionProv: string): string => {
    const match = regionProv.match(/\(([^)]+)\)/);
    let code = match ? match[1] : '';
    code = code.replace(/11/g, 'I1').replace(/12/g, 'I2').replace(/V12/g, 'VI2').replace(/1112/g, 'III2');
    return code;
};

const speciesNameToIdMap = new Map(processedSpecies.map(s => [s.scientificName, s.id]));
speciesNameToIdMap.set("Pinus pinaster var maghrebiana", speciesNameToIdMap.get("Pinus pinaster moghrebiana")!);
speciesNameToIdMap.set("Pin d'Alep", speciesNameToIdMap.get("Pinus halepensis")!);

const regionCodeToIdMap = new Map(regions.map(r => [r.code, r.id]));

const ocrData = [
    { dranef: "RSK", peuplement: "Maamora Alll4", n_peup: "III1-QS-001", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "Maamora AVI2", n_peup: "III1-QS-002", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "Maamora AVI3", n_peup: "III1-QS-003", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "Maamora AVII3", n_peup: "III1-QS-004", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "Maamora BV6", n_peup: "III1-QS-006", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "Maamora BV13", n_peup: "III1-QS-007", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "Maamora BVI11", n_peup: "III1-QS-009", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "Maamora BVII1", n_peup: "III1-QS-010", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "MaamoraBVII7", n_peup: "III1-QS-011", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "Maamora DIV3-4", n_peup: "III1-QS-017", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "Tiliouine", n_peup: "III2-QS-004", espece: "Quercus suber", regio: "Plateau Central (III2)" },
    { dranef: "RSK", peuplement: "Timkssaouine", n_peup: "III2-QS-003", espece: "Quercus suber", regio: "Plateau Central (III2)" },
    { dranef: "casa-centre", peuplement: "Beni Abid", n_peup: "III2-QS-001", espece: "Quercus suber", regio: "Plateau Central (III2)" },
    { dranef: "RSK", peuplement: "Temara", n_peup: "III2-QS-002", espece: "Quercus suber", regio: "Plateau Central (III2)" },
    { dranef: "RSK", peuplement: "Zitchouène", n_peup: "III2-QS-005", espece: "Quercus suber", regio: "Plateau Central (1112)" },
    { dranef: "TTH", peuplement: "Boussafi", n_peup: "11-QS-001", espece: "Quercus suber", regio: "Rif Atlanique (11)" },
    { dranef: "TTH", peuplement: "Ain Rami", n_peup: "12-QS-001", espece: "Quercus suber", regio: "Rif Occidental (12)" },
    { dranef: "Fes-Meknes", peuplement: "Bab Azhar II", n_peup: "IV2-QS-002", espece: "Quercus suber", regio: "Moy Atlas Ori (IV2)" },
    { dranef: "Fes-Meknes", peuplement: "Bab Azhar I", n_peup: "IV2-QS-001", espece: "Quercus suber", regio: "Moy Atlas Ori (IV2)" },
    { dranef: "TTH", peuplement: "Bouhachem", n_peup: "12-PPM-001", espece: "Pinus pinaster var maghrebiana", regio: "Rif Occidental (12)" },
    { dranef: "TTH", peuplement: "Madissouka", n_peup: "12-PPM-002", espece: "Pinus pinaster var maghrebiana", regio: "Rif Occidental (12)" },
    { dranef: "TTH", peuplement: "Adeldal(Taria)", n_peup: "12-PPM-003", espece: "Pinus pinaster var maghrebiana", regio: "Rif Occidental (12)" },
    { dranef: "TTH", peuplement: "Tidiouine", n_peup: "12-PPM-004", espece: "Pinus pinaster var maghrebiana", regio: "Rif Occidental (12)" },
    { dranef: "Fes-Meknes", peuplement: "Tamrabta", n_peup: "IV1-PPM-002", espece: "Pinus pinaster var maghrebiana", regio: "Moy Atlas occ (IV1)" },
    { dranef: "Fes-Meknes", peuplement: "Zaouia d'Ifrane", n_peup: "IV1-PPM-003", espece: "Pinus pinaster var maghrebiana", regio: "Moy Atlas occ (IV1)" },
    { dranef: "BMK", peuplement: "Talaghine", n_peup: "IV1-PPM-004", espece: "Pinus pinaster var maghrebiana", regio: "Moy Atlas occ (IV1)" },
    { dranef: "Fes-Meknes", peuplement: "Tamjout", n_peup: "VI3-PPM-001", espece: "Pinus pinaster var maghrebiana", regio: "Haut Atlas Ori (V12)" },
    { dranef: "BMK", peuplement: "Anefgou", n_peup: "VI3-PPM-001", espece: "Pinus pinaster var maghrebiana", regio: "Haut Atlas Ori (VI3)" },
    { dranef: "TTH", peuplement: "Koudiat Ramla", n_peup: "12-PPI-001", espece: "Pinus pinaster var maghrebiana", regio: "Rif Occidental (12)" },
    { dranef: "BMK", peuplement: "Amassin", n_peup: "VI2-PPM-002", espece: "Pinus pinaster var maghrebiana", regio: "Haut Atlas Cen (VI2)" },
    { dranef: "BMK", peuplement: "Sidi meskour", n_peup: "VI2-PPM-001", espece: "Pinus pinaster var maghrebiana", regio: "Haut Atlas Cen (V12)" },
    { dranef: "BMK", peuplement: "Taghmarit", n_peup: "IV1-CA-004", espece: "Cedrus atlantica", regio: "Moy Atlas occ (IV1)" },
    { dranef: "BMK", peuplement: "Jbel Roumyat", n_peup: "IV1-CA-003", espece: "Cedrus atlantica", regio: "Moy Atlas occ (IV1)" },
    { dranef: "Fes-Meknes", peuplement: "Mlcaid sehb/P121", n_peup: "IV1-CA-002", espece: "Cedrus atlantica", regio: "Moy Atlas occ (IV1)" },
    { dranef: "Fes-Meknes", peuplement: "Sidi M'Guild/P31", n_peup: "IV1-CA-001", espece: "Cedrus atlantica", regio: "Moy Atlas occ (IV1)" },
    { dranef: "TTH", peuplement: "Bab Ckhiker", n_peup: "12-CA-004", espece: "Cedrus atlantica", regio: "Rif Occidental (12)" },
    { dranef: "TTH", peuplement: "Tizi ifri", n_peup: "12-CA-003", espece: "Cedrus atlantica", regio: "Rif Occidental (12)" },
    { dranef: "TTH", peuplement: "Jbel Laarz", n_peup: "12-CA-002", espece: "Cedrus atlantica", regio: "Rif Occidental (12)" },
    { dranef: "BMK", peuplement: "Talaghine", n_peup: "IV1-CA-005", espece: "Cedrus atlantica", regio: "Moy Atlas occ (IV1)" },
    { dranef: "BMK", peuplement: "Ijdrane", n_peup: "IV1-CA-008", espece: "Cedrus atlantica", regio: "Moy Atlas occ (IV1)" },
    { dranef: "Fes-Meknes", peuplement: "Tamtroucht/P211", n_peup: "IV2-CA-002", espece: "Cedrus atlantica", regio: "Moy Atlas Ori (IV2)" },
    { dranef: "Fes-Meknes", peuplement: "Tizi Aïni", n_peup: "IV2-CA-004", espece: "Cedrus atlantica", regio: "Moy Atlas Ori (IV2)" },
    { dranef: "BMK", peuplement: "Bouadile", n_peup: "VI3-CA-002", espece: "Cedrus atlantica", regio: "Haut Atlas ori (VI3)" },
    { dranef: "BMK", peuplement: "Boucèdre", n_peup: "IV1-CA-006", espece: "Cedrus atlantica", regio: "Moy Atlas occ (IV1)" },
    { dranef: "BMK", peuplement: "Aguelmam Aziza", n_peup: "IV1-CA-007", espece: "Cedrus atlantica", regio: "Moy Atlas occ (IV1)" },
    { dranef: "TTH", peuplement: "Ben Karriche", n_peup: "12-TA-001", espece: "Tetraclinis articulata", regio: "Rif Atlanique (11)" },
    { dranef: "casa-centre", peuplement: "Laâchach", n_peup: "III2-TA-001", espece: "Tetraclinis articulata", regio: "Plateau central (III2)" },
    { dranef: "ORIENTAL", peuplement: "Jbel Tilila", n_peup: "II1-TA-001", espece: "Tetraclinis articulata", regio: "Plaine Moulouya (111)" },
    { dranef: "ORIENTAL", peuplement: "Debdou", n_peup: "II1-TA-002", espece: "Tetraclinis articulata", regio: "Plaine Moulouya (II1)" },
    { dranef: "ORIENTAL", peuplement: "Jorf El ouarzn", n_peup: "II1-TA-003", espece: "Tetraclinis articulata", regio: "Plaine Moulouya (111)" },
    { dranef: "Marrakech-safi", peuplement: "Ouirgane", n_peup: "VI1-TA-001", espece: "Tetraclinis articulata", regio: "Haut Atlas Oc.(VII)" },
    { dranef: "Marrakech-safi", peuplement: "Ourika", n_peup: "VI1-TA-002", espece: "Tetraclinis articulata", regio: "Haut Atlas Oc. (VI1)" },
    { dranef: "Sous-Massa", peuplement: "Tazioukt", n_peup: "VI1-TA-003", espece: "Tetraclinis articulata", regio: "Haut Atlas Oc. (VI1)" },
    { dranef: "Sous-Massa", peuplement: "Ourgue", n_peup: "VI1-TA-004", espece: "Tetraclinis articulata", regio: "Haut Atlas Oc. (VI1)" },
    { dranef: "BMK", peuplement: "Ouzoud-entifa", n_peup: "VI2-TA-001", espece: "Tetraclinis articulata", regio: "Haut Atlas Cen (VI2)" },
    { dranef: "BMK", peuplement: "Koumch", n_peup: "VI3-TA-001", espece: "Tetraclinis articulata", regio: "Haut Atlas Ori (VI3)" },
    { dranef: "Sous-Massa", peuplement: "Taznakht", n_peup: "VII1-TA-001", espece: "Tetraclinis articulata", regio: "Souss Nord (VII1)" },
    { dranef: "Marrakech-safi", peuplement: "Bouachach", n_peup: "VII1-TA-002", espece: "Tetraclinis articulata", regio: "Souss Nord (VII1)" },
    { dranef: "Marrakech-safi", peuplement: "El Kouach", n_peup: "VII1-TA-003", espece: "Tetraclinis articulata", regio: "Souss Nord (VII1)" },
    { dranef: "Marrakech-safi", peuplement: "Amsitten", n_peup: "VII1-TA-004", espece: "Tetraclinis articulata", regio: "Souss Nord (VII1)" },
    { dranef: "Marrakech-safi", peuplement: "Ida Ou Guelloul", n_peup: "VII1-TA-005", espece: "Tetraclinis articulata", regio: "Souss Nord (VII1)" },
    { dranef: "Marrakech-safi", peuplement: "Isk N'Zbib", n_peup: "VII1-TA-006", espece: "Tetraclinis articulata", regio: "Souss Nord (VII1)" },
    { dranef: "Marrakech-safi", peuplement: "Agouirar", n_peup: "VII1-TA-007", espece: "Tetraclinis articulata", regio: "Souss Nord (VII1)" },
    { dranef: "Sous-Massa", peuplement: "Lakhssas", n_peup: "VII2-TA-001", espece: "Tetraclinis articulata", regio: "Souss Sud (VII2)" },
    { dranef: "Marrakech-safi", peuplement: "Ighil Ahachi", n_peup: "VI1-CUP-001", espece: "Cupressus atlantica", regio: "Haut Atlas Oc. (VI1)" },
    { dranef: "Marrakech-safi", peuplement: "Taws", n_peup: "VI1-CUP-002", espece: "Cupressus atlantica", regio: "Haut Atlas Oc. (VI1)" },
    { dranef: "Marrakech-safi", peuplement: "Oukoum", n_peup: "VI1-CUP-004", espece: "Cupressus atlantica", regio: "Haut Atlas Oc.(VI1)" },
    { dranef: "Marrakech-safi", peuplement: "Idni", n_peup: "VI1-CUP-003", espece: "Cupressus atlantica", regio: "Haut Atlas Oc.(VI1)" },
    { dranef: "Marrakech-safi", peuplement: "Ighzer N'sserdane", n_peup: "VI1-CUP-005", espece: "Cupressus atlantica", regio: "Haut Atlas Oc.(VI1)" },
    { dranef: "Marrakech-safi", peuplement: "Rikt", n_peup: "VI1-CUP-006", espece: "Cupressus atlantica", regio: "Haut Atlas Oc.(VI1)" },
    { dranef: "Marrakech-safi", peuplement: "Aghbar", n_peup: "VI1-CUP-007", espece: "Cupressus atlantica", regio: "Haut Atlas Oc. (VI1)" },
    { dranef: "Sous-Massa", peuplement: "Imi Ammas", n_peup: "VI1-CUP-008", espece: "Cupressus atlantica", regio: "Haut Atlas Oc. (VI1)" },
    { dranef: "Sous-Massa", peuplement: "Taghzout", n_peup: "VI1-CUP-009", espece: "Cupressus atlantica", regio: "Haut Atlas Oc. (VI1)" },
    { dranef: "Fes-Meknes", peuplement: "Aknoul", n_peup: "13-PH-001", espece: "Pin d'Alep", regio: "Rif Oriental (13)" },
    { dranef: "ORIENTAL", peuplement: "Lalla Mimouna", n_peup: "II1-PH-001", espece: "Pin d'Alep", regio: "Plaine Moulouya (II1)" },
    { dranef: "Fes-Meknes", peuplement: "Zaouia d'Ifrane", n_peup: "IV1-PH-002", espece: "Pin d'Alep", regio: "Moy Atlas occ (IV1)" },
    { dranef: "Fes-Meknes", peuplement: "Skoura", n_peup: "IV2-PH-001", espece: "Pin d'Alep", regio: "Moy Atlas Ori (IV2)" },
    { dranef: "Marrakech-safi", peuplement: "Imintala", n_peup: "VI1-PH-001", espece: "Pin d'Alep", regio: "Haut Atlas Oc. (VI1)" },
    { dranef: "Marrakech-safi", peuplement: "Mejou-ljoukak", n_peup: "VI1-PH-002", espece: "Pin d'Alep", regio: "Haut Atlas Oc.(VI1)" },
    { dranef: "Marrakech-safi", peuplement: "Tizi Ghoran", n_peup: "VI1-PH-003", espece: "Pin d'Alep", regio: "Haut Atlas Oc.(VI1)" },
    { dranef: "Marrakech-safi", peuplement: "Tizgui", n_peup: "VI1-PH-004", espece: "Pin d'Alep", regio: "Haut Atlas Oc.(VI1)" },
    { dranef: "Marrakech-safi", peuplement: "Arbalou-Azrif", n_peup: "VI1-PH-005", espece: "Pin d'Alep", regio: "Haut Atlas Oc.(VI1)" },
    { dranef: "Sous-Massa", peuplement: "Silmimt", n_peup: "VI1-PH-006", espece: "Pin d'Alep", regio: "Haut Atlas Oc.(VI1)" },
    { dranef: "BMK", peuplement: "Ourtadla", n_peup: "VI2-PH-001", espece: "Pin d'Alep", regio: "Haut Atlas Cen (VI2)" },
    { dranef: "BMK", peuplement: "Aït Bou Issa", n_peup: "VI2-PH-002", espece: "Pin d'Alep", regio: "Haut Atlas Cen (VI2)" },
    { dranef: "BMK", peuplement: "Aït Tamlil", n_peup: "VI2-PH-003", espece: "Pin d'Alep", regio: "Haut Atlas Cen (VI2)" },
    { dranef: "BMK", peuplement: "Tamga", n_peup: "VI2-PH-004", espece: "Pin d'Alep", regio: "Haut Atlas Cen (V12)" },
    { dranef: "BMK", peuplement: "Taggourte", n_peup: "VI2-PH-005", espece: "Pin d'Alep", regio: "Haut Atlas Cen (VI2)" },
    { dranef: "BMK", peuplement: "Tifni-Aït-Chitachen", n_peup: "VI2-PH-006", espece: "Pin d'Alep", regio: "Haut Atlas Cen (VI2)" },
    { dranef: "BMK", peuplement: "Bouadile Izza Atmane", n_peup: "VI2-PH-001", espece: "Pin d'Alep", regio: "Haut Atlas Cen (VI2)" },
    { dranef: "RSK", peuplement: "Maamora D IV5-6-7-9-10", n_peup: "III1-QS-018", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "Maamora B II 9", n_peup: "III1-QS-005", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "E 18-9", n_peup: "III1-QS-019", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "DI 5-15", n_peup: "III1-QS-013", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "D III 9-11", n_peup: "III1-QS-016", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "D III 9", n_peup: "III1-QS-015", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "D III 7", n_peup: "III1-QS-014", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "D13", n_peup: "III1-QS-012", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "RSK", peuplement: "B VI 6", n_peup: "III1-QS-008", espece: "Quercus suber", regio: "Mamora (III1)" },
    { dranef: "Marrakech-safi", peuplement: "Tadmant", n_peup: "VI1-PPM-001", espece: "Pinus pinaster var maghrebiana", regio: "Haut Atlas Oc.(VI1)" },
    { dranef: "Fes-Meknes", peuplement: "Tlet ouziza", n_peup: "IV2-CA-001", espece: "Cedrus atlantica", regio: "Moy Atlas Ori (IV2)" },
    { dranef: "Fes-Meknes", peuplement: "Taffert", n_peup: "IV2-CA-003", espece: "Cedrus atlantica", regio: "Moy Atlas Ori (IV2)" },
    { dranef: "Fes-Meknes", peuplement: "Ich N'Tamghilt", n_peup: "IV2-CA-005", espece: "Cedrus atlantica", regio: "Moy Atlas Ori (IV2)" },
    { dranef: "BMK", peuplement: "Mitkane", n_peup: "VI3-CA-001", espece: "Cedrus atlantica", regio: "Haut Atlas ori (VI3)" },
];

const dranefMapping: { [key: string]: string } = {
    "RSK": "Rabat Sale Kenitra",
    "casa-centre": "Rabat Sale Kenitra",
    "TTH": "Tanger Tétouan Al Houceima",
    "Fes-Meknes": "Fès-Meknès",
    "BMK": "Beni Mellal Khenifra",
    "ORIENTAL": "Oriental",
    "Marrakech-safi": "Marrakech Safi",
    "Sous-Massa": "Souss Massa"
};

const uniqueOcrData = ocrData.filter((item, index, self) => 
    index === self.findIndex((t) => (
        t.n_peup === item.n_peup
    ))
);

const seedStands: SeedStand[] = uniqueOcrData.map(item => {
    const regionCode = getRegionCode(item.regio);
    const dranefFullName = dranefMapping[item.dranef] || item.dranef;
    return {
        id: item.n_peup,
        name: item.peuplement,
        dranef: dranefFullName,
        speciesId: speciesNameToIdMap.get(item.espece) || 'unknown',
        regionId: regionCodeToIdMap.get(regionCode) || 'unknown',
    };
}).filter(item => item.speciesId !== 'unknown' && item.regionId !== 'unknown');

const stationSeedNeeds: StationSeedNeed[] = [
    { id: 'ssn-01', srsId: 'srs-01', speciesId: 'esp-047', requestedQuantityKg: 5, outgoingQuantity3YearsKg: 10, oldStockGerminationRate: 85, submissionDate: '2024-05-10' },
    { id: 'ssn-02', srsId: 'srs-01', speciesId: 'esp-034', requestedQuantityKg: 15, outgoingQuantity3YearsKg: 50, oldStockGerminationRate: 90, submissionDate: '2024-05-11' },
    { id: 'ssn-03', srsId: 'srs-02', speciesId: 'esp-098', requestedQuantityKg: 20, outgoingQuantity3YearsKg: 45, oldStockGerminationRate: 78, submissionDate: '2024-05-12' },
];

const generateHardcodedData = (): MockData => ({
    srs: [
        { id: 'srs-01', name: 'Azrou', dranef: 'Fès-Meknès', province: 'Ifrane' },
        { id: 'srs-02', name: 'Sidi Amira', dranef: 'Marrakech Safi', province: 'Essaouira' },
        { id: 'srs-03', name: 'Chefchaouen', dranef: 'Tanger Tétouan Al Houceima', province: 'Chefchaouen' },
        { id: 'srs-04', name: 'Marrakech', dranef: 'Marrakech Safi', province: 'Marrakech' },
    ],
    species: processedSpecies,
    regions: regions,
    provenances: provenances,
    prestataires: [
        { id: 'prest-01', name: 'Forêt Pro', address: '12 Rue de la Forêt, Rabat', phone: '0537000001' },
        { id: 'prest-02', name: 'Semences Atlas', address: 'Avenue Atlas, Ifrane', phone: '0535000002' },
        { id: 'prest-03', name: 'Vert-Service', address: 'Quartier Industriel, Marrakech', phone: '0524000003' },
    ],
    seedStands: seedStands,
    lots: [
        // Harvests
        { id: '23-PH-I3-001', quantityKg: 15000, numberOfBags: 150, extractedSeedQuantityKg: 4.5, harvestYear: 2023, harvestDate: '2023-06-15', category: 'Récolte', speciesId: 'esp-034', srsId: 'srs-01', prestataireId: 'prest-02', status: 'En stock', seedStandId: '13-PH-001' },
        { id: '23-FA-IV2-001', quantityKg: 200, harvestYear: 2023, harvestDate: '2023-07-20', category: 'Récolte', speciesId: 'esp-076', srsId: 'srs-02', prestataireId: 'prest-01', status: 'En stock', seedStandId: 'VI1-TA-002', numberOfBags: 2, extractedSeedQuantityKg: 200 },
        { id: '24-PC-IV1-001', quantityKg: 12000, numberOfBags: 120, extractedSeedQuantityKg: 4.8, harvestYear: 2024, harvestDate: '2024-03-05', category: 'Récolte', speciesId: 'esp-047', srsId: 'srs-01', prestataireId: 'prest-02', status: 'En stock', seedStandId: 'IV1-CA-001' },
        { id: '22-TA-IV2-001', quantityKg: 5000, numberOfBags: 50, harvestYear: 2022, harvestDate: '2022-08-01', category: 'Récolte', speciesId: 'esp-014', srsId: 'srs-03', status: 'Distribué', seedStandId: 'VI1-TA-001' },
        // Purchases
        { id: '24-PPM-A-001', quantityKg: 50, harvestYear: 2024, harvestDate: '2024-05-10', category: 'Achat', speciesId: 'esp-029', srsId: 'srs-02', prestataireId: 'prest-01', status: 'En stock', provenanceId: 'prov-05' },
        { id: '23-AS-A-001', quantityKg: 100, harvestYear: 2023, harvestDate: '2023-11-20', category: 'Achat', speciesId: 'esp-098', srsId: 'srs-04', prestataireId: 'prest-03', status: 'En stock', provenanceId: 'prov-06' },
        { id: '24-AS-IV1-001', quantityKg: 80, harvestYear: 2024, harvestDate: '2024-02-10', category: 'Achat', speciesId: 'esp-098', srsId: 'srs-04', status: 'En traitement', provenanceId: 'prov-06' },

    ],
    seedTreatments: [
        { id: 'TRT-001', lotId: '24-AS-IV1-001', treatmentType: 'Trempage', startDate: '2024-02-11', endDate: '2024-02-12', operator: 'Ahmed Ali', status: 'Terminé', observations: 'Trempage 24h dans l\'eau.' },
        { id: 'TRT-002', lotId: '24-PC-IV1-001', treatmentType: 'Stratification à froid', startDate: '2024-03-06', endDate: '2024-04-06', operator: 'Fatima Zohra', status: 'En cours' },
        { id: 'TRT-003', lotId: '23-PH-I3-001', treatmentType: 'Traitement fongicide', startDate: '2023-06-16', endDate: '2023-06-16', operator: 'Ahmed Ali', status: 'Terminé', observations: 'Application de Thiram.' },
    ],
    qualityChecks: [
        { id: 'QC-001', lotId: '23-PH-I3-001', date: '2023-06-20', germinationRate: 92, purity: 99, moistureContent: 8.5, thousandSeedWeight: 5.2 },
        { id: 'QC-002', lotId: '23-FA-IV2-001', date: '2023-07-25', germinationRate: 88, purity: 98, thousandSeedWeight: 15.5 },
        { id: 'QC-003', lotId: '24-AS-IV1-001', date: '2024-02-15', germinationRate: 74 },
        { id: 'QC-004', lotId: '24-AS-IV1-001', date: '2024-02-28', germinationRate: 85, purity: 97 },
        { id: 'QC-005', lotId: '24-PC-IV1-001', date: '2024-05-10', germinationRate: 90, purity: 99, moistureContent: 8.6, thousandSeedWeight: 5.3 },
        { id: 'QC-006', lotId: '23-PH-I3-001', date: '2024-01-15', germinationRate: 89, purity: 99, moistureContent: 8.7, thousandSeedWeight: 5.2 },
        { id: 'QC-007', lotId: '23-PH-I3-001', date: '2024-07-10', purity: 98.5, moistureContent: 8.8 },
    ],
    stockItems: [
        { id: 'STK-001', lotId: '23-PH-I3-001', speciesId: 'esp-034', quantityKg: 4.5, entryDate: '2023-07-01', srsId: 'srs-01' },
        { id: 'STK-002', lotId: '23-FA-IV2-001', speciesId: 'esp-076', quantityKg: 200, entryDate: '2023-08-01', srsId: 'srs-02' },
        { id: 'STK-003', lotId: '24-PC-IV1-001', speciesId: 'esp-047', quantityKg: 4.8, entryDate: '2024-03-20', srsId: 'srs-01' },
        { id: 'STK-A-001', lotId: '24-PPM-A-001', speciesId: 'esp-029', quantityKg: 50, entryDate: '2024-05-10', srsId: 'srs-02' },
        { id: 'STK-A-002', lotId: '23-AS-A-001', speciesId: 'esp-098', quantityKg: 100, entryDate: '2023-11-20', srsId: 'srs-04' },
    ],
    purchaseRecords: [
        { id: 'ACHAT-001', purchaseType: 'Bon de commande', purchaseOrderNumber: 'BC-2024-15', receptionReportNumber: 'PV-2024-12', speciesId: 'esp-029', prestataireId: 'prest-01', entryDate: '2024-05-10', quantityKg: 50, srsId: 'srs-02', lotId: '24-PPM-A-001', provenanceId: 'prov-05' },
        { id: 'ACHAT-002', purchaseType: 'Marché', purchaseOrderNumber: 'M-2023-08', speciesId: 'esp-098', prestataireId: 'prest-03', entryDate: '2023-11-20', quantityKg: 100, srsId: 'srs-04', lotId: '23-AS-A-001', provenanceId: 'prov-06' },
    ],
    fructificationEvaluations: [
        { 
            id: 'FE-001', 
            programId: 'PE-2024-A', 
            srsId: 'srs-01', 
            standName: 'Peuplement Azrou 1',
            evaluationDate: '2024-04-15',
            participants: 'Ahmed Ali, Fatima Zohra',
            speciesId: 'esp-047', // Cedrus atlantica
            age: 80,
            density: 250,
            regenerationRate: 'Moyen',
            healthStatus: 'Bon',
            samplingMethod: 'Par branches fructifères',
            sampleSize: 10,
            treeEvaluations: [
                { id: 't1', x: 33.3, y: -5.1, circumference: 120, height: 25, totalFructiferousBranches: 50, sampledBranches: 5, fruitsOnSampledBranches: 150, totalFruitsOnTree: 1500, fruitsOnGround: 3, fructificationIndex: 4 },
                { id: 't2', x: 33.4, y: -5.2, circumference: 135, height: 28, totalFructiferousBranches: 65, sampledBranches: 5, fruitsOnSampledBranches: 200, totalFruitsOnTree: 2600, fruitsOnGround: 4, fructificationIndex: 5 },
            ],
            overallFructification: 4,
            fruitMaturity: 'En cours de maturation',
            observations: 'La fructification est prometteuse pour la saison à venir.'
        },
        { 
            id: 'FE-002', 
            programId: 'PE-2024-B',
            srsId: 'srs-02', 
            standName: 'Arganeraie Souss',
            evaluationDate: '2024-05-20',
            participants: 'Youssef Cherkaoui',
            speciesId: 'esp-098', // Argania spinosa
            age: 150,
            density: 100,
            regenerationRate: 'Faible',
            healthStatus: 'Moyen, quelques signes de stress hydrique',
            samplingMethod: 'Par classes de diamètre de branches',
            sampleSize: 5,
            treeEvaluations: [
                 { id: 't3', circumference: 200, height: 8, totalFructiferousBranches: 20, sampledBranches: 5, fruitsOnSampledBranches: 300, totalFruitsOnTree: 1200, fruitsOnGround: 5, fructificationIndex: 5 },
            ],
            overallFructification: 5,
            fruitMaturity: 'Mûrs',
            observations: 'Bonne production malgré le manque de pluie.'
        }
    ],
    // FIX: Corrected corrupted data and completed the array
    seedRequests: [
        { id: 'DMD-001', dranef: 'Fès-Meknès', province: 'Ifrane', supplyContract: 'MC-2024-01', perimeterName: 'Périmètre Azrou', entrepreneurId: 'prest-01', speciesId: 'esp-047', calculatedSeedQuantityKg: 60, requestDate: '2024-01-10', status: 'Traité' },
        { id: 'DMD-002', dranef: 'Marrakech Safi', province: 'Essaouira', supplyContract: 'MC-2024-02', perimeterName: 'Périmètre Chiadma', entrepreneurId: 'prest-03', speciesId: 'esp-098', calculatedSeedQuantityKg: 300, requestDate: '2024-02-05', status: 'Validé' },
        { id: 'DMD-003', dranef: 'Tanger Tétouan Al Houceima', province: 'Chefchaouen', supplyContract: 'MC-2024-03', perimeterName: 'Périmètre Talassemtane', entrepreneurId: 'prest-02', speciesId: 'esp-029', calculatedSeedQuantityKg: 120, requestDate: '2024-03-12', status: 'Nouveau' },
        { id: 'DMD-004', dranef: 'Fès-Meknès', province: 'Ifrane', supplyContract: 'MC-2024-04', perimeterName: 'Périmètre Timahdite', entrepreneurId: 'prest-01', speciesId: 'esp-034', calculatedSeedQuantityKg: 250, requestDate: '2024-04-01', status: 'Nouveau' }
    ],
    // FIX: Added missing properties to satisfy MockData type
    evaluationPrograms: [
        { id: 'PE-2024-A', srsId: 'srs-01', speciesId: 'esp-047', province: 'Ifrane', programmedDate: '2024-04-10', realDate: '2024-04-15', status: 'Terminé', seedStandId: 'IV1-CA-001' },
        { id: 'PE-2024-B', srsId: 'srs-02', speciesId: 'esp-098', province: 'Essaouira', programmedDate: '2024-05-15', realDate: '2024-05-20', status: 'Terminé' },
        { id: 'PE-2024-C', srsId: 'srs-03', speciesId: 'esp-029', province: 'Chefchaouen', programmedDate: '2024-06-20', status: 'Planifié', seedStandId: '12-PPM-001' },
    ],
    distributions: [
        { id: 'DIST-001', stockItemId: 'STK-001', quantityKg: 20, destination: 'Projet de reboisement Azrou', distributionDate: '2023-09-01' },
        { id: 'DIST-002', stockItemId: 'STK-A-002', quantityKg: 50, destination: 'Pépinière Marrakech', distributionDate: '2024-01-15' },
    ],
    stationSeedNeeds,
    gisLayers: []
});

// FIX: Exported functions to resolve import errors.
// Simulates an API call to get mock data. Caches the data.
export const generateMockData = async (): Promise<MockData> => {
    console.log("Generating or retrieving mock data...");
    if (cachedData) {
        console.log("Returning cached data.");
        return Promise.resolve(cachedData);
    }
    return new Promise(resolve => {
        setTimeout(() => {
            console.log("Generating new mock data.");
            cachedData = generateHardcodedData();
            resolve(cachedData);
        }, 1500); // Simulate network delay
    });
};

// Simulates calling the Gemini API for insights
export const getAIInsights = async (summary: any): Promise<string> => {
    console.log("Simulating Gemini API call with summary:", summary);
    
    // This is a mocked response. In a real application, this would be an API call.
    /*
    const ai = new GoogleGenAI({ apiKey: FAKE_API_KEY });
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Based on this seed stock summary, provide 3 brief, actionable insights for a manager. Summary: ${JSON.stringify(summary)}. Format as: **Insight Title** : Insight text.`
    });
    return response.text;
    */
    
    return new Promise(resolve => {
        setTimeout(() => {
            const insights = [
                `**Alert Stock** : Le stock total de ${summary.totalStockKg.toFixed(2)} kg est critique. Prioriser les nouvelles récoltes et achats pour les espèces en déficit.`,
                `**Contrôle Qualité** : Avec ${summary.pendingQc} lots non-conformes, une révision des protocoles de contrôle ou des fournisseurs est nécessaire pour améliorer la qualité.`,
                `**Déficit Majeur** : Le déficit pour ${summary.deficits[0]?.speciesName || 'certaines espèces'} est important. Lancer un programme d'évaluation de fructification pour cette espèce.`
            ];
            resolve(insights.join('\n\n'));
        }, 2000); // Simulate API call delay
    });
};