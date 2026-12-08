import { appEnvironment } from '@/config/runtime';
import { WelcomeScreen } from '@/features/welcome/welcome-screen';

export default function Index() {
  return <WelcomeScreen environment={appEnvironment()} />;
}
