import React from 'react';
import ForgeReconciler, { Inline, Lozenge, Select, Stack, Strong, Text, Textfield, TextArea, useConfig } from '@forge/react';

const STATUS_OPTIONS = [
  { label: 'Accepted', value: 'accepted' },
  { label: 'Proposed', value: 'proposed' },
  { label: 'Superseded', value: 'superseded' },
  { label: 'Rejected', value: 'rejected' },
];
const DOMAIN_OPTIONS = ['security', 'data', 'architecture', 'compliance', 'general'].map((v) => ({ label: v, value: v }));
const val = (v) => (v && typeof v === 'object' ? v.value : v);
const lines = (v) => String(v ?? '').split('\n').map((s) => s.trim()).filter(Boolean);

const View = () => {
  const c = useConfig();
  if (!c?.statement) return <Text>Configure this macro to record a decision.</Text>;
  const status = val(c.status) ?? 'accepted';
  return (
    <Stack space="space.100">
      <Inline space="space.100" alignBlock="center">
        <Strong>{c.id || 'Decision'}</Strong>
        <Lozenge appearance={status === 'accepted' ? 'success' : 'default'}>{status}</Lozenge>
        {c.domain ? <Lozenge appearance="new">{val(c.domain)}</Lozenge> : null}
      </Inline>
      <Text>{c.statement}</Text>
      {c.owner ? <Text>{`Owner: ${c.owner}`}</Text> : null}
      <Text>{`${lines(c.forbid).length} forbidden pattern(s), ${lines(c.require).length} required pattern(s)`}</Text>
    </Stack>
  );
};

const Config = () => (
  <>
    <Textfield name="id" label="Decision id" placeholder="DEC-402" />
    <TextArea name="statement" label="Decision" placeholder="All API endpoints must use OAuth 2.1." />
    <Select name="status" label="Status" options={STATUS_OPTIONS} />
    <Select name="domain" label="Domain" options={DOMAIN_OPTIONS} />
    <Textfield name="owner" label="Owner (team or person)" />
    <TextArea name="forbid" label="Forbidden patterns (one per line)" placeholder="/legacy[-_ ]?auth[-_ ]?token/i" />
    <TextArea name="require" label="Required patterns (one per line)" />
    <Textfield name="scope" label="Apply required patterns when this matches" placeholder="/router\.(get|post)\(/" />
  </>
);

ForgeReconciler.render(<React.StrictMode><View /></React.StrictMode>);
ForgeReconciler.addConfig(<Config />);
