import { useSimulationStore } from './store/useSimulationStore';
import BriefingRoom from './pages/BriefingRoom';
import Courtroom from './pages/Courtroom';
import Debrief from './pages/Debrief';

function App() {
  const currentScreen = useSimulationStore((state) => state.currentScreen);

  return (
    <>
      {currentScreen === 'briefing' && <BriefingRoom />}
      {currentScreen === 'courtroom' && <Courtroom />}
      {currentScreen === 'debrief' && <Debrief />}
    </>
  );
}

export default App;
