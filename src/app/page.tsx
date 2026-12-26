import { App } from '../components/shell/App.tsx';
import { LoadingScreen } from '../components/shell/LoadingScreen.tsx';

export default function Page() {
  return <>
    <LoadingScreen />
    {/* Solid, and there from the start: some browsers are reported to blur the top of a page that has no strip like this. */}
    <div id="top" aria-hidden="true" />
    <App />
  </>;
}
