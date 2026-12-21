import { expect, it } from 'vitest';
import { checkReport } from '../lib/server/report';

const facts = { minutes: 20, solved: 1, problems: 1, submissions: 2 };
const reply = (areas: object[]) =>
  `Here is the report:\n${JSON.stringify({ summary: 's', areas, nextSteps: ['x'] })}\nDone.`;

it('keeps real quotes and drops invented ones', () => {
  const report = checkReport(
    reply([
      {
        name: 'Code',
        score: 4,
        comment: 'c',
        evidence: ['I would use a hash map', 'I invented this'],
      },
      { name: 'Testing', score: 3, comment: 'c', evidence: ['I tested everything'] },
      { name: 'Communication', score: 1, comment: 'not shown', evidence: [] },
    ]),
    'So,  I would use a\nhash map here.',
    facts,
  );
  expect(report.areas.map((a) => [a.score, a.evidence.length])).toEqual([
    [4, 1],
    [null, 0],
    [1, 0],
  ]);
  expect(report.facts).toEqual(facts);
});

it('rejects a reply that is not a report', () => {
  expect(() => checkReport('Sorry, I cannot.', '', facts)).toThrow();
  expect(() =>
    checkReport(reply([{ name: 'Code', score: 9, comment: '', evidence: [] }]), '', facts),
  ).toThrow();
});
