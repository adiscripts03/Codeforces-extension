export interface SampleTest {
  input: string;
  output: string;
}

export function extractPreText(pre: Element): string {
  const lines = pre.querySelectorAll('.test-example-line');
  if (lines.length > 0) {
    return Array.from(lines)
      .map((line) => (line.textContent ?? '').replace(/\u00a0/g, ' '))
      .join('\n')
      .replace(/\n+$/, '');
  }

  const clone = pre.cloneNode(true) as Element;
  for (const br of Array.from(clone.querySelectorAll('br'))) {
    br.replaceWith('\n');
  }
  return (clone.textContent ?? '').replace(/\u00a0/g, ' ').replace(/^\n+|\n+$/g, '');
}

export function extractAllSampleTests(doc: Document = document): SampleTest[] {
  const sampleContainer =
    doc.querySelector('.problem-statement .sample-tests .sample-test') ??
    doc.querySelector('.problem-statement .sample-test');
  if (!sampleContainer) return [];

  const inputs = Array.from(
    doc.querySelectorAll('.problem-statement .sample-test .input pre'),
  );
  const outputs = Array.from(
    doc.querySelectorAll('.problem-statement .sample-test .output pre'),
  );

  const count = Math.max(inputs.length, outputs.length);
  const tests: SampleTest[] = [];
  for (let i = 0; i < count; i++) {
    tests.push({
      input: inputs[i] ? extractPreText(inputs[i]) : '',
      output: outputs[i] ? extractPreText(outputs[i]) : '',
    });
  }
  return tests;
}
