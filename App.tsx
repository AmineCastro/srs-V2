

import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import HarvestAndLotManagement from './components/LotManagement';
import QualityControl from './components/QualityControl';
import FructificationEvaluation from './components/FructificationEvaluation';
import SeedRequests from './components/SeedNeeds';
import StationNeeds from './components/StationNeeds';
import EvaluationProgram from './components/EvaluationProgram';
import StockExits from './components/Distribution';
import { Page, MockData, NotificationType, Role } from './types';
import SpeciesManagement from './components/SpeciesManagement';
import ProviderManagement from './components/ProviderManagement';
import SrsManagement from './components/SrsManagement';
import SeedTreatment from './components/SeedTreatment';
import RegionManagement from './components/RegionManagement';
import { generateMockData } from './services/geminiService';
import Spinner from './components/shared/Spinner';
import Notification from './components/shared/Notification';
import LoginScreen from './components/LoginScreen';
import StockEntries from './components/StockEntries';
import StockMovements from './components/StockMovements';
import SeedStandManagement from './components/SeedStandManagement';
import GisManagement from './components/GisManagement';
import Reporting from './components/Reporting';


const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [data, setData] = useState<MockData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<NotificationType | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<Role>(null);

  useEffect(() => {
    const fetchData = async () => {
        try {
            setLoading(true);
            const mockData = await generateMockData();
            setData(mockData);
            setError(null);
        } catch (err) {
            setError('Failed to load application data.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };
    fetchData();
  }, []);

  const showNotification = (notificationDetails: NotificationType) => {
    setNotification(notificationDetails);
    setTimeout(() => {
      setNotification(null);
    }, 4000); // Hide after 4 seconds
  };
  
  const handleLogout = () => {
    setCurrentUserRole(null);
    setCurrentPage('dashboard');
  };

  const renderContent = () => {
    if (loading) {
        return (
            <div className="flex justify-center items-center w-full h-full">
                <Spinner />
                <p className="ml-4 text-slate-600">Chargement des données de l'application...</p>
            </div>
        );
    }

    if (error || !data) {
        return <div className="text-center text-red-500 font-semibold p-8">{error || 'Aucune donnée disponible.'}</div>;
    }


    switch (currentPage) {
      case 'dashboard':
        return <Dashboard data={data} setData={setData} currentUserRole={currentUserRole!} />;
      case 'seed-requests':
        return <SeedRequests data={data} setData={setData} currentUserRole={currentUserRole!} showNotification={showNotification} />;
      case 'station-needs':
        return <StationNeeds data={data} setData={setData} currentUserRole={currentUserRole!} showNotification={showNotification} />;
      case 'evaluation-program':
        return <EvaluationProgram data={data} setData={setData} currentUserRole={currentUserRole!} />;
      case 'fructification-evaluation':
        return <FructificationEvaluation data={data} setData={setData} currentUserRole={currentUserRole!} />;
      case 'harvest-and-lots':
        return <HarvestAndLotManagement data={data} setData={setData} currentUserRole={currentUserRole!} />;
      case 'seed-treatment':
        return <SeedTreatment data={data} setData={setData} currentUserRole={currentUserRole!} />;
      case 'quality-control':
        return <QualityControl data={data} setData={setData} currentUserRole={currentUserRole!} />;
      case 'stock-entries':
        return <StockEntries data={data} setData={setData} />;
      case 'stock-exits':
        return <StockExits data={data} setData={setData} currentUserRole={currentUserRole!} />;
      case 'stock-movements':
        return <StockMovements data={data} currentUserRole={currentUserRole!} />;
      case 'reporting':
        return <Reporting data={data} currentUserRole={currentUserRole!} />;
      case 'species-management':
        return <SpeciesManagement data={data} setData={setData} />;
      case 'region-management':
        return <RegionManagement data={data} setData={setData} />;
      case 'provider-management':
        return <ProviderManagement data={data} setData={setData} />;
      case 'seed-stand-management':
        return <SeedStandManagement data={data} setData={setData} />;
      case 'srs-management':
        return <SrsManagement />;
      case 'gis-management':
        return <GisManagement data={data} setData={setData} showNotification={showNotification} />;
      default:
        return <Dashboard data={data} setData={setData} currentUserRole={currentUserRole!} />;
    }
  };

  if (!currentUserRole) {
      return <LoginScreen onLogin={setCurrentUserRole} />;
  }

  return (
    <div className="flex h-screen bg-slate-100 font-sans">
      <Sidebar 
        currentPage={currentPage} 
        setCurrentPage={setCurrentPage}
        currentUserRole={currentUserRole}
        onLogout={handleLogout}
      />
      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        <Notification notification={notification} />
        {renderContent()}
      </main>
    </div>
  );
};

export default App;