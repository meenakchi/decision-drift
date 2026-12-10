import React, { useEffect, useState } from 'react';
import ForgeReconciler, { SectionMessage, Spinner, Stack, Text, useProductContext } from '@forge/react';
import { invoke } from '@forge/bridge';
import { DriftReport, Owners } from './components/DriftReport.jsx';

const App = () => {
  const context = useProductContext();
  const [state, setState] = useState({ status: 'loading' });
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!context) return;
    const issueKey = context.extension?.issue?.key;
    invoke('getIssueDrift', { issueKey })
      .then((data) => setState({ status: 'ready', data }))
      .catch((e) => setState({ status: 'error', message: e.message }));
  }, [context]);

  const requestException = async (finding) => {
    try {
      await invoke('proposeException', {
        issueKey: state.data.issueKey,
        decisionId: finding.decisionId,
        reason: 'Requested from the DecisionDrift panel.',
      });
      setNotice({ appearance: 'confirmation', text: `Exception request posted for ${finding.decisionId}.` });
    } catch (e) {
      setNotice({ appearance: 'error', text: e.message });
    }
  };

  if (state.status === 'loading') return <Spinner label="Checking recorded decisions" />;
  if (state.status === 'error') {
    return (
      <SectionMessage appearance="error" title="Could not check this issue">
        <Text>{state.message}</Text>
      </SectionMessage>
    );
  }
  return (
    <Stack space="space.200">
      {state.data.decisionCount === 0 ? (
        <SectionMessage appearance="warning" title="No decisions recorded yet">
          <Text>Add a Decision macro to a Confluence page, or seed demo decisions.</Text>
        </SectionMessage>
      ) : null}
      {notice ? <SectionMessage appearance={notice.appearance}><Text>{notice.text}</Text></SectionMessage> : null}
      <DriftReport result={state.data.result} onException={requestException} />
      <Owners owners={state.data.owners} />
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
