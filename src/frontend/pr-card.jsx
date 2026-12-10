import React, { useEffect, useState } from 'react';
import ForgeReconciler, { SectionMessage, Spinner, Text, useProductContext } from '@forge/react';
import { invoke } from '@forge/bridge';
import { DriftReport } from './components/DriftReport.jsx';

const App = () => {
  const context = useProductContext();
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    if (!context) return;
    invoke('getPrDrift')
      .then((data) => setState({ status: 'ready', data }))
      .catch((e) => setState({ status: 'error', message: e.message }));
  }, [context]);

  if (state.status === 'loading') return <Spinner label="Checking this pull request" />;
  if (state.status === 'error') {
    return (
      <SectionMessage appearance="error" title="Could not check this pull request">
        <Text>{state.message}</Text>
      </SectionMessage>
    );
  }
  return <DriftReport result={state.data.result} />;
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
