import React from 'react';
import { CodeBlock, Heading, Inline, Link, Lozenge, SectionMessage, Stack, Strong, Text } from '@forge/react';

const APPEARANCE = { high: 'removed', medium: 'moved', low: 'inprogress', none: 'success' };

export const RiskBadge = ({ risk }) => (
  <Lozenge appearance={APPEARANCE[risk] ?? 'default'} isBold>{`Drift risk: ${risk}`}</Lozenge>
);

const location = (e) => (e.file ? `${e.file}:${e.line}` : `line ${e.line}`);

export const Finding = ({ finding: f, onException }) => (
  <Stack space="space.150">
    <Inline space="space.100" alignBlock="center">
      <Lozenge appearance={APPEARANCE[f.severity] ?? 'default'}>{f.severity}</Lozenge>
      <Strong>{`${f.decisionId}: ${f.decisionTitle}`}</Strong>
    </Inline>
    <Text>{f.explanation}</Text>
    {/* Citation diff: recorded decision on the left, offending content on the right. */}
    <Inline space="space.300" alignBlock="start" spread="space-between">
      <Stack space="space.075">
        <Strong>Recorded decision</Strong>
        <Text>{f.statement}</Text>
        {f.owner ? <Text>{`Owner: ${f.owner}`}</Text> : null}
        {f.source?.url ? <Link href={f.source.url} openNewTab>{f.source.pageTitle ?? 'Decision page'}</Link> : null}
      </Stack>
      <Stack space="space.075">
        <Strong>Found in this change</Strong>
        {f.evidence.map((e, i) => (
          <CodeBlock key={i} text={`${location(e)}\n${e.snippet}`} showLineNumbers={false} />
        ))}
      </Stack>
    </Inline>
    {onException ? <Link href="#" onClick={() => onException(f)}>Request an exception for this decision</Link> : null}
  </Stack>
);

export const DriftReport = ({ result, onException }) => {
  if (!result) return null;
  if (!result.findings.length) {
    return (
      <SectionMessage appearance="success" title="No conflicts with recorded decisions">
        <Text>{`Checked against ${result.decisionsChecked} decision(s).`}</Text>
      </SectionMessage>
    );
  }
  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <RiskBadge risk={result.risk} />
        <Text>{`${result.findings.length} finding(s), checked ${result.decisionsChecked} decision(s)`}</Text>
      </Inline>
      {result.findings.map((f, i) => (
        <Finding key={`${f.decisionId}-${i}`} finding={f} onException={onException} />
      ))}
    </Stack>
  );
};

export const Owners = ({ owners }) =>
  owners?.length ? (
    <Stack space="space.050">
      <Heading size="small">Who to ask</Heading>
      {owners.map((o, i) => (
        <Text key={i}>{`${o.role}: ${o.name ?? o.accountId}`}</Text>
      ))}
    </Stack>
  ) : null;
