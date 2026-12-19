import { useState } from 'react';
import { CategoryId } from './models/feedback';
import { useFeedbackViewModel } from './viewmodels/useFeedbackViewModel';
import { AppShell } from './components/layout/AppShell';
import { DashboardScreen } from './components/screens/DashboardScreen';
import { AddFeedbackScreen } from './components/screens/AddFeedbackScreen';
import { AiAnalysisScreen } from './components/screens/AiAnalysisScreen';
import { TrendsScreen } from './components/screens/TrendsScreen';
import { RecommendationsScreen } from './components/screens/RecommendationsScreen';
import { MemoryInsightsScreen } from './components/screens/MemoryInsightsScreen';

export default function App() {
  const vm = useFeedbackViewModel();
  const [selectedCategoryId, setSelectedCategoryId] = useState<CategoryId>('delivery_experience');

  const handleInspectCategory = (categoryId: CategoryId) => {
    setSelectedCategoryId(categoryId);
    vm.setActiveScreen('analysis');
  };

  return (
    <AppShell vm={vm}>
      {vm.activeScreen === 'dashboard' && (
        <DashboardScreen vm={vm} onInspectCategory={handleInspectCategory} />
      )}
      {vm.activeScreen === 'add-feedback' && <AddFeedbackScreen vm={vm} />}
      {vm.activeScreen === 'analysis' && (
        <AiAnalysisScreen
          vm={vm}
          selectedCategoryId={selectedCategoryId}
          onSelectCategoryId={setSelectedCategoryId}
        />
      )}
      {vm.activeScreen === 'trends' && <TrendsScreen vm={vm} />}
      {vm.activeScreen === 'recommendations' && <RecommendationsScreen vm={vm} />}
      {vm.activeScreen === 'memory' && <MemoryInsightsScreen vm={vm} />}
    </AppShell>
  );
}
