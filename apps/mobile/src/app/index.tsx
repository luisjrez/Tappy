import { appEnvironment } from '@/config/runtime';
import { EntryScreen } from '@/features/session/entry-screen';

export default function Index() {
  return <EntryScreen environment={appEnvironment()} />;
}
